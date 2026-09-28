import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { explainFeedback } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { Material } from "@/models/Material";

export const maxDuration = 120;

/** "Jelaskan dengan kata-katamu": nilai penjelasan mahasiswa atas bab `n` (mulai 0) dan beri umpan balik. */
export const POST = withAuth<{ id: string; n: string }>(async (req, session, { id, n }) => {
  const index = Number(n);
  if (!Number.isInteger(index) || index < 0) return jsonError("Bab tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.split(/\s+/).filter(Boolean).length < 15) return jsonError("Tulis minimal 15 kata supaya bisa dinilai.");
  if (text.length > 4000) return jsonError("Penjelasan terlalu panjang (maks. ±600 kata).");

  const feedback = await explainFeedback(id, session.userId, index, text);
  if (!feedback) return jsonError("Materi atau bab tidak ditemukan", 404);

  // XP sekali per bab, hanya bila sudah cukup paham (lewat driver agar tetap tersimpan walau schema dev versi lama)
  let xp = 0;
  if (feedback.score >= 60) {
    const res = await Material.collection.updateOne(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) },
      { $addToSet: { explainedChapters: index } },
    );
    if (res.modifiedCount) {
      await awardXp(session.userId, XP.explain);
      xp = XP.explain;
    }
  }
  track(session.userId, "jelaskan");
  return NextResponse.json({ ...feedback, xp });
});
