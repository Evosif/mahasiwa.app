import { NextResponse, after } from "next/server";
import { connectDB } from "@/lib/db";
import { jsonError } from "@/lib/api";
import { clientIp, rateLimit, rateLimitKey } from "@/lib/rate-limit";
import { appOrigin, createResetLink, emailEnabled, sendResetEmail } from "@/lib/password-reset";
import { User } from "@/models/User";

/** Batas total email reset per hari (semua pengguna), supaya kuota Resend (paket gratis 100/hari) tidak habis diserang. */
const DAILY_EMAILS = Number(process.env.RESET_EMAIL_DAILY_LIMIT) || 100;

/**
 * Lupa kata sandi: `{ email }`. Jawabannya selalu sama (tidak membocorkan email mana yang terdaftar), termasuk waktunya:
 * tautan dibuat dan email dikirim sesudah respons (`after`), jadi email terdaftar tidak lebih lambat dari yang tidak.
 * Batas: 10 permintaan/jam per IP, 3/jam per email, dan `DAILY_EMAILS` email/hari untuk seluruh aplikasi.
 * Tanpa layanan email (RESEND_API_KEY + EMAIL_FROM), `email: false` → halaman menyarankan menghubungi admin.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const { email } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim())) return jsonError("Email tidak valid");
  const address = email.trim().toLowerCase();
  if (!rateLimit(`forgot-ip:${ip}`, 10, 3600_000) || !rateLimit(`forgot:${rateLimitKey(address)}`, 3, 3600_000))
    return jsonError("Terlalu banyak permintaan. Coba lagi nanti.", 429);
  if (!emailEnabled()) return NextResponse.json({ ok: true, email: false });
  await connectDB();
  const user = await User.findOne({ email: address }).select("name email").lean();
  if (user) {
    const origin = appOrigin(req);
    after(async () => {
      // Dihitung hanya untuk akun yang benar-benar dikirimi, supaya alamat asal-asalan tidak menghabiskan jatah harian
      if (!rateLimit("forgot-daily", DAILY_EMAILS, 24 * 3600_000)) return console.warn("Batas email reset harian tercapai; email tidak dikirim.");
      await sendResetEmail(user.email, user.name, await createResetLink(user._id, origin)).catch((err) => console.error("Email reset gagal", err));
    });
  }
  return NextResponse.json({ ok: true, email: true });
}
