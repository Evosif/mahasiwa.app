import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { schedule, type Grade } from "@/lib/srs";
import { awardXp, XP } from "@/lib/xp";
import { Flashcard } from "@/models/Flashcard";

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => null);
  const grade = body && typeof body === "object" ? (body as { grade?: unknown }).grade : undefined;
  if (typeof grade !== "number" || ![0, 1, 2, 3].includes(grade)) return jsonError("Nilai tidak valid");
  // Coba ulang bila ada ulasan lain untuk kartu yang sama pada saat bersamaan (optimistic locking via updatedAt).
  for (let attempt = 0; attempt < 3; attempt++) {
    const card = await Flashcard.findOne({ _id: id, userId: session.userId });
    if (!card) return jsonError("Kartu tidak ditemukan", 404);
    // XP hanya untuk kartu yang memang jatuh tempo (mengulang kartu yang belum waktunya tidak menambah XP)
    const due = !card.dueAt || card.dueAt.getTime() <= Date.now() + 60_000;
    const next = schedule(card, grade as Grade);
    const updated = await Flashcard.findOneAndUpdate(
      {
        _id: card._id,
        userId: card.userId,
        updatedAt: card.updatedAt,
        dueAt: card.dueAt ?? null,
        repetitions: card.repetitions ?? 0,
      },
      { $set: { ...next, reviewedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!updated) continue;
    const status = due ? await awardXp(session.userId, XP.flashcardReview) : null;
    track(session.userId, "ulang-kartu");
    return NextResponse.json({ dueAt: updated.dueAt, interval: updated.interval, status });
  }
  return jsonError("Kartu sedang diperbarui. Coba lagi.", 409);
});
