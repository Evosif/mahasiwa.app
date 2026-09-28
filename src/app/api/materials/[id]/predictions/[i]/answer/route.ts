import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { predictionAnswer } from "@/lib/study";

export const maxDuration = 90;

/** Contoh jawaban bernilai A untuk prediksi soal ke-`i` (dibuat saat kunci pertama kali dibuka, lalu disimpan). */
export const POST = withAuth<{ id: string; i: string }>(async (_req, session, { id, i }) => {
  const index = Number(i);
  if (!Number.isInteger(index) || index < 0 || index > 50) return jsonError("Soal tidak ditemukan", 404);
  const answer = await predictionAnswer(id, session.userId, index);
  if (answer === null) return jsonError("Soal tidak ditemukan", 404);
  return NextResponse.json({ answer });
});
