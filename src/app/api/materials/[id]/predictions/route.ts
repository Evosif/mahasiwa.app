import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { generatePredictions } from "@/lib/study";
import { Material } from "@/models/Material";

export const maxDuration = 300;

export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId, status: "ready" });
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  m.predictions = (await generatePredictions(id, session.userId)) as typeof m.predictions;
  await m.save();
  return NextResponse.json({ ok: true });
});
