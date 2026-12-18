import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "./db";
import { authSecret, SESSION_COOKIE } from "./secret";
import { banActive } from "./moderation";
import { applyStreakFreeze } from "./xp";
import { User } from "@/models/User";

/** `sv` = versi sesi pengguna saat token dibuat; admin menaikkannya ("paksa keluar") agar token lama ditolak. */
export type Session = { userId: string; name: string; sv?: number };

export async function createSession({ userId, name }: { userId: string; name: string }) {
  const current = await User.findById(userId).select("sessionVersion").lean();
  const token = await new SignJWT({ userId, name, sv: current?.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(authSecret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

async function verifyToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    return { userId: String(payload.userId), name: String(payload.name), sv: typeof payload.sv === "number" ? payload.sv : 0 };
  } catch {
    return null;
  }
}

export async function getSession() {
  return verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Untuk server component/page: redirect ke login jika belum masuk. Sesi yang sudah dicabut admin (versi lama) atau
 * akunnya hilang → keluar lewat /api/auth/logout (cookie dihapus; /login langsung tidak cukup karena proxy masih
 * menganggap token sah). Akun diblokir → /diblokir.
 */
export const requireUser = cache(async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();
  const user = await User.findById(session.userId).lean();
  if (!user || (user.sessionVersion ?? 0) !== (session.sv ?? 0)) redirect("/api/auth/logout");
  if (banActive(user)) redirect("/diblokir");
  if (user.bannedAt) User.updateOne({ _id: user._id }, { $set: { bannedAt: null, bannedUntil: null, banReason: "" } }).catch(() => {}); // blokir sementara sudah lewat
  // Absen kemarin tapi punya pelindung streak → dipakai sekarang, sebelum halaman menghitung streak
  await applyStreakFreeze(user).catch((err) => console.error("[streak] gagal memakai pelindung:", err));
  return user;
});

/** Untuk route handler: kembalikan session atau null (handler yang membalas 401). */
export async function apiSession() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  return session;
}

// Status blokir & versi sesi per pengguna untuk API, di-cache sebentar supaya tiap permintaan tidak membaca database.
// Tindakan admin langsung menghapus cache-nya (forgetGate); instance lain menyusul paling lambat GATE_TTL.
type Gate = { at: number; sv: number; bannedAt: Date | null; bannedUntil: Date | null };
const g = globalThis as unknown as { _mhsGate?: Map<string, Gate> };
const gates = g._mhsGate ?? (g._mhsGate = new Map());
const GATE_TTL = 30_000;

export const forgetGate = (userId: string) => gates.delete(userId);

/** "expired" = sesi dicabut/akun hilang, "banned" = diblokir, null = boleh lanjut. */
export async function sessionBlock(session: Session): Promise<"expired" | "banned" | null> {
  let gate = gates.get(session.userId);
  if (!gate || Date.now() - gate.at > GATE_TTL) {
    const u = await User.findById(session.userId).select("sessionVersion bannedAt bannedUntil").lean();
    if (!u) return "expired";
    if (gates.size > 5000) gates.clear();
    gate = { at: Date.now(), sv: u.sessionVersion ?? 0, bannedAt: u.bannedAt ?? null, bannedUntil: u.bannedUntil ?? null };
    gates.set(session.userId, gate);
  }
  if (gate.sv !== (session.sv ?? 0)) return "expired";
  return banActive(gate) ? "banned" : null;
}
