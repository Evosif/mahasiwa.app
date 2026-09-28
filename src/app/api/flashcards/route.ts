import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { toDeckCard } from "@/lib/flashcards";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";

/** Kartu yang ditulis pengguna sendiri (tab Kelola → Tambah Kartu). */
export const POST = withAuth(async (req, session) => {
  const body = await req.json().catch(() => ({}));
  const front = String(body.front ?? "").trim();
  const back = String(body.back ?? "").trim();
  if (!front || !back) return jsonError("Isi pertanyaan dan jawaban dulu");
  if (front.length > 500 || back.length > 3000) return jsonError("Isi kartu terlalu panjang");
  if (!isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId })))
    return jsonError("Materi tidak ditemukan", 404);
  const card = await Flashcard.create({
    userId: session.userId,
    materialId: body.materialId,
    front,
    back,
    topic: String(body.topic ?? "").slice(0, 200),
  });
  return NextResponse.json({ card: toDeckCard(card.toObject()) });
});
