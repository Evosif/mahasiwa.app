import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { toDeckCard } from "@/lib/flashcards";
import { Flashcard } from "@/models/Flashcard";

/** Ubah isi kartu (tab Kelola). Jadwal ulang (SM-2) tidak berubah. */
export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  if (!isValidObjectId(id)) return jsonError("Kartu tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const front = String(body.front ?? "").trim();
  const back = String(body.back ?? "").trim();
  if (!front || !back) return jsonError("Isi pertanyaan dan jawaban dulu");
  if (front.length > 500 || back.length > 3000) return jsonError("Isi kartu terlalu panjang");
  const card = await Flashcard.findOneAndUpdate(
    { _id: id, userId: session.userId },
    { front, back, topic: String(body.topic ?? "").slice(0, 200) },
    { returnDocument: "after" },
  ).lean();
  if (!card) return jsonError("Kartu tidak ditemukan", 404);
  return NextResponse.json({ card: toDeckCard(card) });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await Flashcard.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
