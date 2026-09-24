import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { generateFlashcards } from "@/lib/study";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";

export const maxDuration = 300;

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const m = await Material.exists({ _id: id, userId: session.userId, status: "ready" });
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const count = Math.min(Math.max(Number(body.count) || 15, 5), 40);
  const cards = await generateFlashcards(id, count);
  await Flashcard.insertMany(cards.map((c) => ({ ...c, userId: session.userId, materialId: id })));
  return NextResponse.json({ added: cards.length });
});
