import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";

const Body = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(200),
});

export async function POST(req: Request) {
  // Satu kelas bisa mendaftar bersamaan lewat Wi-Fi kampus yang sama (satu IP), jadi batasnya longgar tapi tetap menahan bot
  if (!rateLimit(`register:${clientIp(req)}`, 30, 3600_000)) return jsonError("Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.", 429);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  await connectDB();
  const email = parsed.data.email.toLowerCase();
  if (await User.exists({ email })) return jsonError("Email sudah terdaftar");
  // Nama sementara dari email; diganti saat onboarding.
  const name = email.split("@")[0].slice(0, 40);
  // Dua pendaftaran bersamaan dengan email sama: indeks unik menolak yang kedua
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(parsed.data.password, 10) }).catch((err) => {
    if ((err as { code?: number })?.code === 11000) return null;
    throw err;
  });
  if (!user) return jsonError("Email sudah terdaftar");
  await createSession({ userId: String(user._id), name });
  return NextResponse.json({ ok: true });
}
