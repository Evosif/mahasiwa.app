import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { resetPassword } from "@/lib/password-reset";

const Body = z.object({
  token: z.string().min(20).max(100),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(200),
});

/** Simpan kata sandi baru dari tautan reset, lalu langsung masuk. */
export async function POST(req: Request) {
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000)) return jsonError("Terlalu banyak percobaan. Coba lagi nanti.", 429);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  await connectDB();
  const user = await resetPassword(parsed.data.token, parsed.data.password);
  if (!user) return jsonError("Tautan sudah tidak berlaku. Minta tautan baru.", 400);
  await createSession({ userId: String(user._id), name: user.name });
  return NextResponse.json({ ok: true });
}
