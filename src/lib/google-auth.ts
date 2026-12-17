import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { SignJWT, createRemoteJWKSet, jwtVerify } from "jose";
import { authSecret } from "./secret";
import { forgetGate } from "./auth";
import type { Back } from "./google-errors";
import { banActive } from "./moderation";
import { User } from "@/models/User";

/**
 * Masuk/daftar dengan Google (OpenID Connect, alur authorization code + PKCE + state + nonce), tanpa pustaka tambahan.
 * Rute: `GET /api/auth/google` (mulai) → Google → `GET /api/auth/google/callback` (tukar kode, buat sesi yang sama
 * dengan login email). Tombolnya hanya tampil bila GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET terisi.
 */

const clientId = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
export const googleEnabled = () => !!(clientId() && clientSecret());

export class GoogleAuthError extends Error {
  constructor(public code: "google_gagal" | "google_email") {
    super(code);
  }
}

export const BACKS: readonly Back[] = ["/login", "/register", "/onboarding"];

/** Tujuan sesudah masuk: hanya alamat di situs ini (tolak `//host`, `/\host`, dan tab/baris baru yang dibuang parser URL). */
export function safeNext(raw: unknown) {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.length > 300) return null;
  try {
    const u = new URL(raw, "http://local.invalid");
    return u.origin === "http://local.invalid" ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}

// --- Cookie sementara (state + PKCE + tujuan), ditandatangani dengan kunci turunan supaya tidak bisa dipakai sebagai cookie sesi.

export const OAUTH_COOKIE = "mhs_oauth";
export const OAUTH_MAX_AGE = 10 * 60;
/** Cookie hanya dikirim ke dua rute Google, dan hanya lewat navigasi dari Google kembali (lax). */
export const OAUTH_OPTIONS = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/api/auth/google" };

/** Alamat di halaman asal tombol untuk melaporkan galat (`next` tetap dibawa). */
export function backLocation(back: Back, next: string | null, error: string) {
  const q = new URLSearchParams({ error });
  if (next) q.set("next", next);
  return `${back}?${q}`;
}

type Pending = { state: string; verifier: string; nonce: string; next: string | null; back: Back };

const pendingKey = () => createHmac("sha256", authSecret()).update("mhs:google-oauth").digest();
const random = () => randomBytes(32).toString("base64url");

/** Alamat persetujuan Google + isi cookie sementara yang harus dipasang di peramban pengguna. */
export async function beginGoogle(redirectUri: string, next: string | null, back: Back) {
  const pending: Pending = { state: random(), verifier: random(), nonce: random(), next, back };
  const cookie = await new SignJWT({ ...pending })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_MAX_AGE}s`)
    .sign(pendingKey());
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: createHash("sha256").update(pending.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), cookie };
}

export async function readPending(token: string | undefined): Promise<Pending | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, pendingKey(), { algorithms: ["HS256"] });
    const { state, verifier, nonce, next, back } = payload;
    if (typeof state !== "string" || typeof verifier !== "string" || typeof nonce !== "string") return null;
    return { state, verifier, nonce, next: safeNext(next), back: BACKS.find((b) => b === back) ?? "/login" };
  } catch {
    return null;
  }
}

// --- Tukar kode → identitas Google

export type GoogleProfile = { sub: string; email: string; name: string };

const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Tukar `code` dengan id_token, periksa tanda tangan/penerbit/audiens/nonce, dan pastikan email terverifikasi Google. */
export async function exchangeCode(code: string, pending: Pending, redirectUri: string): Promise<GoogleProfile> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId(),
      client_secret: clientSecret(),
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: pending.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch((err) => {
    console.error("Google token gagal", err);
    return null;
  });
  if (!res?.ok) {
    if (res) console.error("Google token gagal", res.status, await res.text().catch(() => "")); // mis. redirect_uri_mismatch
    throw new GoogleAuthError("google_gagal");
  }
  const { id_token } = await res.json().catch(() => ({}));
  if (typeof id_token !== "string") throw new GoogleAuthError("google_gagal");
  const claims = await jwtVerify(id_token, jwks, {
    algorithms: ["RS256"],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId(),
  }).then(
    (r) => r.payload,
    (err) => {
      console.error("id_token Google tidak sah", err);
      throw new GoogleAuthError("google_gagal");
    },
  );
  if (claims.nonce !== pending.nonce || typeof claims.sub !== "string" || typeof claims.email !== "string") throw new GoogleAuthError("google_gagal");
  if (claims.email_verified !== true && claims.email_verified !== "true") throw new GoogleAuthError("google_email");
  return { sub: claims.sub, email: claims.email.trim().toLowerCase(), name: typeof claims.name === "string" ? claims.name : "" };
}

// --- Akun

type SignIn = { status: "banned" } | { status: "ok"; id: string; name: string; onboarded: boolean; created: boolean };

const findExisting = async (p: GoogleProfile) => (await User.findOne({ googleId: p.sub })) ?? (await User.findOne({ email: p.email }));

/**
 * Cari akun dari ID Google (atau email yang sama) atau buat baru. Email dari Google sudah terverifikasi, jadi akun
 * yang sudah ada dengan email itu ditautkan.
 *
 * Pendaftaran email di sini belum memverifikasi email, jadi orang lain bisa mendaftar lebih dulu dengan email korban
 * dan menyimpan kata sandinya ("pre-hijacking"). Karena itu saat akun email ditautkan ke Google untuk pertama kali,
 * kata sandi lamanya dihapus dan sesi lain dikeluarkan; pengguna sah bisa membuat kata sandi baru lewat "Lupa kata sandi?".
 */
export async function signInWithGoogle(p: GoogleProfile): Promise<SignIn> {
  let user = await findExisting(p);
  let created = false;
  if (!user) {
    const name = (p.name || p.email.split("@")[0]).trim().slice(0, 40) || "Mahasiswa";
    try {
      user = await User.create({ name, email: p.email, googleId: p.sub });
      created = true;
    } catch (err) {
      if ((err as { code?: number })?.code !== 11000) throw err;
      user = await findExisting(p); // dua permintaan bersamaan: yang kedua memakai akun yang sudah jadi
    }
    if (!user) throw new GoogleAuthError("google_gagal");
  }
  if (user.googleId && user.googleId !== p.sub) throw new GoogleAuthError("google_gagal"); // email ini sudah tersambung ke akun Google lain
  if (banActive(user)) return { status: "banned" };
  if (!user.googleId) {
    const linked = await User.updateOne(
      { _id: user._id, $or: [{ googleId: { $exists: false } }, { googleId: null }] },
      { $set: { googleId: p.sub, passwordHash: "" }, $inc: { sessionVersion: 1 } },
    );
    if (!linked.modifiedCount) {
      const fresh = await User.findById(user._id).select("googleId").lean();
      if (fresh?.googleId !== p.sub) throw new GoogleAuthError("google_gagal");
    }
    forgetGate(String(user._id));
  }
  return { status: "ok", id: String(user._id), name: user.name, onboarded: user.onboarded, created };
}
