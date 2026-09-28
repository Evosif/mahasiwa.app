import { NextResponse, after } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { processExamPrediction } from "@/lib/study";
import { ExamPrediction } from "@/models/ExamPrediction";

/** Buat ulang prediksi dari soal lama yang sama (juga dipakai saat proses sebelumnya gagal). */
export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await ExamPrediction.findOneAndUpdate({ _id: id, userId: session.userId }, { status: "processing", error: null });
  if (!p) return jsonError("Prediksi tidak ditemukan", 404);
  after(() => processExamPrediction(id));
  return NextResponse.json({ ok: true });
});
