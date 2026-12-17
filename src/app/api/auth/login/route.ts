import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { clientIp, rateLimit, rateLimitKey } from "@/lib/rate-limit";
import { banActive, banMessage } from "@/lib/moderation";
import { User } from "@/models/User";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string") return jsonError("Email dan kata sandi wajib diisi");
  // Cegah tebak kata sandi: 10 percobaan per email+IP dan 100 per IP tiap 15 menit (satu kelas bisa berbagi Wi-Fi kampus).
  // Batas per email TANPA IP (40/15 menit) mengunci per akun — tebakan dari banyak IP "berbeda" (header
  // palsu/botnet) tidak bisa memindahkan embernya; sandi yang dicetak salah 40x jelas bukan pengguna sah.
  const ip = clientIp(req);
  const key = email.trim().toLowerCase().slice(0, 254);
  const emailKey = rateLimitKey(key);
  if (
    !rateLimit(`login-email:${emailKey}`, 40, 15 * 60_000) ||
    !rateLimit(`login:${ip}:${emailKey}`, 10, 15 * 60_000) ||
    !rateLimit(`login-ip:${ip}`, 100, 15 * 60_000)
  )
    return jsonError("Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.", 429);
  await connectDB();
  const user = await User.findOne({ email: key });
  // Akun yang dibuat lewat Google belum punya kata sandi: arahkan ke tombol Google / "Lupa kata sandi?"
  if (user && !user.passwordHash)
    return jsonError("Akun ini masuk lewat Google. Klik “Lanjutkan dengan Google”, atau pakai “Lupa kata sandi?” untuk membuat kata sandi.", 401);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return jsonError("Email atau kata sandi salah", 401);
  if (banActive(user)) return jsonError(banMessage(user), 403);
  await createSession({ userId: String(user._id), name: user.name });
  return NextResponse.json({ ok: true });
}
