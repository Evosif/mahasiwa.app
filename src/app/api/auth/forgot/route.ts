import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { jsonError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { appOrigin, createResetLink, emailEnabled, sendResetEmail } from "@/lib/password-reset";
import { User } from "@/models/User";

/**
 * Lupa kata sandi: `{ email }`. Jawabannya selalu sama (tidak membocorkan email mana yang terdaftar).
 * Tanpa layanan email (RESEND_API_KEY + EMAIL_FROM), `email: false` → halaman menyarankan menghubungi admin.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const { email } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim())) return jsonError("Email tidak valid");
  const address = email.trim().toLowerCase();
  if (!rateLimit(`forgot-ip:${ip}`, 10, 3600_000) || !rateLimit(`forgot:${address}`, 3, 3600_000))
    return jsonError("Terlalu banyak permintaan. Coba lagi nanti.", 429);
  if (!emailEnabled()) return NextResponse.json({ ok: true, email: false });
  await connectDB();
  const user = await User.findOne({ email: address }).select("name email").lean();
  if (user) await sendResetEmail(user.email, user.name, await createResetLink(user._id, appOrigin(req)));
  return NextResponse.json({ ok: true, email: true });
}
