import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { ExamPrediction } from "@/models/ExamPrediction";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await ExamPrediction.findOne({ _id: id, userId: session.userId }).select("status error").lean();
  if (!p) return jsonError("Prediksi tidak ditemukan", 404);
  return NextResponse.json({ status: p.status, error: p.error });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await ExamPrediction.findOneAndDelete({ _id: id, userId: session.userId });
  if (!p) return jsonError("Prediksi tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});
