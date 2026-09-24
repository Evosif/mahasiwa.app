import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { enrichVocab, extractVocab, type VocabItem } from "@/lib/english";
import { awardXp, XP } from "@/lib/xp";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";

export const maxDuration = 120;

/** Tambah kosakata: `{ words: "a, b\nc" }` atau ambil dari materi: `{ materialId, count }`. */
export const POST = withAuth(async (req, session) => {
  const body = await req.json();
  let items: VocabItem[];
  if (body.materialId) {
    if (!isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId, status: "ready" })))
      return jsonError("Materi tidak ditemukan atau belum siap", 404);
    items = await extractVocab(body.materialId, Math.min(Math.max(Number(body.count) || 15, 5), 30));
  } else {
    const words = String(body.words ?? "")
      .split(/[\n,;]+/)
      .map((w) => w.trim())
      .filter((w) => w && w.length <= 60);
    if (!words.length) return jsonError("Tulis minimal satu kata");
    if (words.length > 25) return jsonError("Maksimal 25 kata sekali tambah");
    items = await enrichVocab([...new Set(words.map((w) => w.toLowerCase()))]);
  }

  const existing = new Set(
    (await Flashcard.find({ userId: session.userId, kind: "vocab" }).select("vocab.word").lean()).map((c) => c.vocab?.word?.toLowerCase()),
  );
  const fresh = items.filter((v) => !existing.has(v.word.toLowerCase()));
  await Flashcard.insertMany(
    fresh.map((v) => ({
      userId: session.userId,
      kind: "vocab",
      materialId: body.materialId || undefined,
      front: v.word,
      back: v.meaning,
      vocab: v,
    })),
  );
  if (fresh.length) await awardXp(session.userId, fresh.length * XP.vocab);
  return NextResponse.json({ added: fresh.length, skipped: items.length - fresh.length });
});
