import { NextResponse, after } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { STALE_MS, processExamPrediction } from "@/lib/study";
import { ExamPrediction } from "@/models/ExamPrediction";

/** Buat ulang prediksi dari soal lama yang sama (juga dipakai saat proses sebelumnya gagal). Tidak dimulai dua kali. */
export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const busySince = new Date(Date.now() - STALE_MS);
  const p = await ExamPrediction.findOneAndUpdate(
    { _id: id, userId: session.userId, $or: [{ status: { $ne: "processing" } }, { updatedAt: { $lt: busySince } }] },
    { status: "processing", error: null },
  );
  if (!p) {
    if (await ExamPrediction.exists({ _id: id, userId: session.userId })) return NextResponse.json({ ok: true }); // masih diproses
    return jsonError("Prediksi tidak ditemukan", 404);
  }
  after(() => processExamPrediction(id));
  return NextResponse.json({ ok: true });
});
