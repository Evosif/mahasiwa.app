import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession, destroySession, forgetGate } from "@/lib/auth";
import { deleteAccount } from "@/lib/account";
import { isAdmin } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";
import { campusByCode, resolveCampus } from "@/lib/campuses";

const Body = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(40),
  university: z.string().trim().max(100).default(""),
  universityCode: z.string().trim().max(16).default(""),
});

export const PATCH = withAuth(async (req, session) => {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return jsonError("Data tidak valid");
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { universityCode, university, ...rest } = parsed.data;
  if (universityCode && !campusByCode(universityCode)) return jsonError("Kampus tidak ditemukan dalam daftar.");
  const campus = resolveCampus(universityCode, university);
  const saved = { ...rest, university: campus?.name ?? university, universityCode: campus?.code ?? "" };
  await User.updateOne({ _id: session.userId }, saved);
  await createSession({ userId: session.userId, name: parsed.data.name });
  // Kembalikan nilai yang sudah dinormalisasi agar form di klien tidak tetap "berubah" setelah disimpan.
  return NextResponse.json({ ok: true, ...saved });
});

/**
 * Hapus akun & semua datanya. Wajib kata sandi (sesi yang tertinggal terbuka tidak bisa menghapus akun orang);
 * akun Google yang belum punya kata sandi mengetik emailnya sebagai konfirmasi.
 */
export const DELETE = withAuth(async (req, session) => {
  if (!rateLimit(`delete-account:${session.userId}`, 5, 15 * 60_000)) return jsonError("Terlalu banyak percobaan. Coba lagi dalam 15 menit.", 429);
  const raw = await req.json().catch(() => null);
  const { password, email } = (raw && typeof raw === "object" ? raw : {}) as { password?: unknown; email?: unknown };
  const user = await User.findById(session.userId).select("passwordHash email").lean();
  if (!user) return jsonError("Akun tidak ditemukan", 404);
  if (isAdmin(user.email)) return jsonError("Akun admin tidak bisa dihapus dari sini.", 403);
  if (user.passwordHash) {
    if (typeof password !== "string" || !password) return jsonError("Masukkan kata sandimu untuk konfirmasi");
    if (!(await bcrypt.compare(password, user.passwordHash))) return jsonError("Kata sandi salah");
  } else if (typeof email !== "string" || email.trim().toLowerCase() !== user.email) {
    return jsonError("Ketik email akunmu dengan benar untuk konfirmasi");
  }
  await deleteAccount(session.userId);
  forgetGate(session.userId); // sesi di perangkat lain langsung ditolak, bukan setelah cache 30 detik
  await destroySession();
  return NextResponse.json({ ok: true });
});
