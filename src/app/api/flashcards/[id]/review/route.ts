import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { schedule, type Grade } from "@/lib/srs";
import { awardXp, XP } from "@/lib/xp";
import { Flashcard } from "@/models/Flashcard";

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const { grade } = await req.json();
  if (![0, 1, 2, 3].includes(grade)) return jsonError("Nilai tidak valid");
  const card = await Flashcard.findOne({ _id: id, userId: session.userId });
  if (!card) return jsonError("Kartu tidak ditemukan", 404);
  // XP hanya untuk kartu yang memang jatuh tempo (mengulang kartu yang belum waktunya tidak menambah XP)
  const due = !card.dueAt || card.dueAt.getTime() <= Date.now() + 60_000;
  Object.assign(card, schedule(card, grade as Grade), { reviewedAt: new Date() });
  await card.save();
  if (due) await awardXp(session.userId, XP.flashcardReview);
  track(session.userId, "ulang-kartu");
  return NextResponse.json({ dueAt: card.dueAt, interval: card.interval });
});
