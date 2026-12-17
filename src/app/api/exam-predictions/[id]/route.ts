import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { STALE_MS, STALLED_ERROR, publicProcessError } from "@/lib/study";
import { ExamPrediction } from "@/models/ExamPrediction";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await ExamPrediction.findOne({ _id: id, userId: session.userId }).select("status error updatedAt").lean();
  if (!p) return jsonError("Prediksi tidak ditemukan", 404);
  // Proses latar hilang (server dimulai ulang): tandai gagal supaya bisa dicoba lagi, bukan menunggu selamanya
  if (p.status === "processing" && p.updatedAt && Date.now() - new Date(p.updatedAt).getTime() > STALE_MS) {
    await ExamPrediction.updateOne({ _id: id, userId: session.userId, status: "processing" }, { $set: { status: "error", error: STALLED_ERROR } });
    return NextResponse.json({ status: "error", error: STALLED_ERROR });
  }
  return NextResponse.json({ status: p.status, error: p.status === "error" ? publicProcessError(p.error) : undefined });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await ExamPrediction.findOneAndDelete({ _id: id, userId: session.userId });
  if (!p) return jsonError("Prediksi tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});
