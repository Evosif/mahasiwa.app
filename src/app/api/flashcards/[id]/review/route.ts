import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { schedule, type Grade } from "@/lib/srs";
import { awardXp, XP } from "@/lib/xp";
import { Flashcard } from "@/models/Flashcard";

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const { grade } = await req.json();
  if (![0, 1, 2, 3].includes(grade)) return jsonError("Nilai tidak valid");
  const card = await Flashcard.findOne({ _id: id, userId: session.userId });
  if (!card) return jsonError("Kartu tidak ditemukan", 404);
  Object.assign(card, schedule(card, grade as Grade));
  await card.save();
  await awardXp(session.userId, XP.flashcardReview);
  return NextResponse.json({ dueAt: card.dueAt, interval: card.interval });
});
