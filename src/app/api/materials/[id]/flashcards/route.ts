import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { loadDeck } from "@/lib/flashcards";
import { generateFlashcards } from "@/lib/study";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";

export const maxDuration = 300;

/** Buat flashcard dengan AI. `replace: true` ("Buat Ulang") mengganti semua kartu lama setelah kartu baru jadi. */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const m = await Material.exists({ _id: id, userId: session.userId, status: "ready" });
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const count = Math.min(Math.max(Number(body.count) || 15, 5), 40);
  const mine = { materialId: id, userId: session.userId, kind: { $ne: "vocab" as const } };
  const old = body.replace ? await Flashcard.find(mine).distinct("_id") : [];
  const cards = await generateFlashcards(id, count, session.userId);
  await Flashcard.insertMany(cards.map((c) => ({ ...c, userId: session.userId, materialId: id })));
  if (old.length) await Flashcard.deleteMany({ _id: { $in: old } });
  return NextResponse.json(await loadDeck(id, session.userId));
});
