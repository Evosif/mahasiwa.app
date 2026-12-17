import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { generatePredictions } from "@/lib/study";
import { Material } from "@/models/Material";

export const maxDuration = 300;

export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.exists({ _id: id, userId: session.userId, status: "ready" });
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  // Lewat driver: field baru (petunjuk, rubrik, …) tetap tersimpan walau schema di server dev masih versi lama.
  // Prediksi baru menggantikan yang lama beserta jawaban latihannya.
  const items = await generatePredictions(id, session.userId);
  await Material.collection.updateOne(
    { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId), status: "ready" },
    { $set: { predictions: items } },
  );
  track(session.userId, "buat-soal");
  return NextResponse.json({ ok: true });
});
