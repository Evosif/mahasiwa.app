import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { gradePrediction } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { Material } from "@/models/Material";

export const maxDuration = 120;

/** Nilai jawaban mahasiswa untuk prediksi soal ke-`i` (mulai 0), simpan sebagai `attempt` soal itu. */
export const POST = withAuth<{ id: string; i: string }>(async (req, session, { id, i }) => {
  const index = Number(i);
  if (!Number.isInteger(index) || index < 0 || index > 50) return jsonError("Soal tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  if (answer.split(/\s+/).filter(Boolean).length < 10) return jsonError("Tulis jawaban minimal 10 kata supaya bisa dinilai.");
  if (answer.length > 8000) return jsonError("Jawaban terlalu panjang (maks. ±1.200 kata).");

  const grade = await gradePrediction(id, session.userId, index, answer);
  if (!grade) return jsonError("Soal tidak ditemukan", 404);

  // XP sekali per soal, saat pertama kali nilainya ≥ 60 (lewat driver: `attempt` di luar schema lama tetap tersimpan)
  const filter = { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) };
  const prev = await Material.collection.findOne(filter, { projection: { predictions: 1 } });
  const passedBefore = !!(prev?.predictions as { attempt?: { passed?: boolean } }[] | undefined)?.[index]?.attempt?.passed;
  const passed = passedBefore || grade.score >= 60;
  await Material.collection.updateOne(filter, { $set: { [`predictions.${index}.attempt`]: { answer, ...grade, passed, at: new Date() } } });
  let xp = 0;
  if (passed && !passedBefore) {
    // Klaim atomik per nomor soal supaya dua permintaan bersamaan tidak memberi XP dua kali.
    const claim = await Material.collection.updateOne(
      { ...filter, essayXpIndexes: { $ne: index } },
      { $addToSet: { essayXpIndexes: index } },
    );
    if (claim.modifiedCount) {
      xp = XP.essay;
      await awardXp(session.userId, xp);
    }
  }

  track(session.userId, "jawab-soal");
  return NextResponse.json({ ...grade, xp });
});
