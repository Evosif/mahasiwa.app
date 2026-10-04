import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "@/models/User";
import { forgetGate } from "./auth";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Alamat aplikasi untuk tautan di email: APP_URL, atau asal permintaan (termasuk header proxy). */
export function appOrigin(req: Request) {
  const env = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (env) return env;
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return host ? `${proto || "https"}://${host}` : new URL(req.url).origin;
}

/** Buat tautan reset baru (tautan lama otomatis tidak berlaku). `hours` = masa berlaku. */
export async function createResetLink(userId: unknown, origin: string, hours = 1) {
  const token = randomBytes(32).toString("base64url");
  await User.updateOne({ _id: userId }, { $set: { resetTokenHash: hash(token), resetTokenExpires: new Date(Date.now() + hours * 3600_000) } });
  return `${origin}/reset-sandi?token=${token}`;
}

/**
 * Email reset butuh Resend + (di produksi) APP_URL: tanpa APP_URL alamat tautan diambil dari header Host/X-Forwarded-Host
 * yang bisa dipalsukan, sehingga token reset korban bisa terkirim ke domain penyerang.
 */
export const emailEnabled = () =>
  !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && (process.env.APP_URL?.trim() || process.env.NODE_ENV !== "production"));

/** Kirim email lewat Resend (https://resend.com). false bila belum dikonfigurasi atau gagal. */
export async function sendResetEmail(to: string, name: string, link: string) {
  if (!emailEnabled()) return false;
  const text = `Hai ${name},\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun mahasiswa.app-mu. Buka tautan ini (berlaku 1 jam):\n${link}\n\nKalau kamu tidak memintanya, abaikan email ini; kata sandimu tidak berubah.\n\nmahasiswa.app`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1c263a">
<h2 style="margin:0 0 12px">Atur ulang kata sandi</h2>
<p>Hai ${name.replace(/[<>&"]/g, "")},</p>
<p>Kami menerima permintaan untuk mengatur ulang kata sandi akun <b>mahasiswa.app</b>-mu. Tautan ini berlaku 1 jam.</p>
<p style="margin:24px 0"><a href="${link}" style="background:#ea580c;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Buat kata sandi baru</a></p>
<p style="color:#5b6477;font-size:13px">Kalau kamu tidak memintanya, abaikan email ini; kata sandimu tidak berubah.</p></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: "Atur ulang kata sandi mahasiswa.app", text, html }),
    });
    if (!res.ok) console.error("Resend gagal", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error(err);
    return false;
  }
}

/** Ganti kata sandi lewat token. Semua sesi lama keluar. Mengembalikan pengguna atau null bila token salah/kedaluwarsa. */
export async function resetPassword(token: string, password: string) {
  if (!/^[\w-]{20,100}$/.test(token)) return null;
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hash(token), resetTokenExpires: { $gt: new Date() } },
    { $set: { passwordHash: await bcrypt.hash(password, 10), resetTokenHash: null, resetTokenExpires: null }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  )
    .select("name")
    .lean();
  if (user) forgetGate(String(user._id));
  return user;
}
