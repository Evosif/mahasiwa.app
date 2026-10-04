import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession, forgetGate } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";

const Body = z.object({
  current: z.string().min(1, "Masukkan kata sandi saat ini").max(200),
  next: z.string().min(8, "Kata sandi baru minimal 8 karakter").max(200),
});

/**
 * Ganti kata sandi; wajib kata sandi lama supaya sesi yang tertinggal terbuka tidak bisa mengambil alih akun.
 * Perangkat lain ikut keluar (versi sesi naik); perangkat ini tetap masuk dengan sesi baru.
 */
export const PUT = withAuth(async (req, session) => {
  if (!rateLimit(`password:${session.userId}`, 5, 15 * 60_000)) return jsonError("Terlalu banyak percobaan. Coba lagi dalam 15 menit.", 429);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { current, next } = parsed.data;
  const user = await User.findById(session.userId).select("passwordHash name").lean();
  if (!user) return jsonError("Akun tidak ditemukan", 404);
  // Akun Google tanpa kata sandi: membuatnya lewat tautan email ("Lupa kata sandi?"), bukan dari sesi yang sedang terbuka
  if (!user.passwordHash) return jsonError("Akunmu masuk lewat Google dan belum punya kata sandi. Untuk membuatnya, pakai “Lupa kata sandi?” di halaman Masuk.");
  if (!(await bcrypt.compare(current, user.passwordHash))) return jsonError("Kata sandi saat ini salah");
  if (current === next) return jsonError("Kata sandi baru harus berbeda dari yang lama");
  await User.updateOne({ _id: session.userId }, { $set: { passwordHash: await bcrypt.hash(next, 10) }, $inc: { sessionVersion: 1 } });
  forgetGate(session.userId);
  await createSession({ userId: session.userId, name: user.name });
  return NextResponse.json({ ok: true });
});
