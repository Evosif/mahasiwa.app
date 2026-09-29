import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { splitChapters } from "@/lib/chapters";
import { track } from "@/lib/track";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";
import { Quiz } from "@/models/Quiz";

type Q = { question?: string; options?: string[]; answerIndex?: number; answer?: string; explanation?: string; chapter?: number };

/**
 * Soal kuis yang salah → flashcard (`{ indices }`), supaya kesalahan ikut pengulangan berjarak (SM-2) dan muncul lagi
 * tepat sebelum lupa. Depan = soal tanpa pilihan (mengingat bebas lebih melekat), belakang = jawaban + pembahasan.
 * Kartu dengan soal yang sama tidak dibuat dua kali.
 */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const quiz = await Quiz.collection.findOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) });
  if (!quiz?.materialId) return jsonError("Kuis tidak ditemukan", 404);
  const questions = (quiz.questions ?? []) as Q[];
  const { indices } = await req.json().catch(() => ({}));
  const picked = [...new Set<number>(Array.isArray(indices) ? indices : [])].filter((i) => Number.isInteger(i) && i >= 0 && i < questions.length).slice(0, 50);
  if (!picked.length) return jsonError("Tidak ada soal yang dipilih");

  const m = await Material.findOne({ _id: quiz.materialId, userId: session.userId }).select("summary").lean();
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  const titles = splitChapters(m.summary ?? "").chapters.map((c) => c.title);

  const cards = picked.map((i) => {
    const q = questions[i];
    const trueFalse = !q.answer && q.options?.length === 2;
    const front = (trueFalse ? `Benar atau salah: ${q.question ?? ""}` : (q.question ?? "")).trim().slice(0, 500);
    const key = q.answer ?? q.options?.[q.answerIndex ?? -1] ?? "";
    const back = `${key}${q.explanation ? `\n\n${q.explanation}` : ""}`.trim().slice(0, 3000);
    return { front, back, topic: typeof q.chapter === "number" ? (titles[q.chapter] ?? "") : "" };
  }).filter((c) => c.front && c.back);

  const existing = new Set(
    (await Flashcard.find({ userId: session.userId, materialId: quiz.materialId, front: { $in: cards.map((c) => c.front) } }).select("front").lean()).map((c) => c.front),
  );
  const fresh = cards.filter((c) => !existing.has(c.front));
  if (fresh.length) await Flashcard.insertMany(fresh.map((c) => ({ ...c, userId: session.userId, materialId: quiz.materialId })));
  track(session.userId, "kartu-dari-kuis");
  return NextResponse.json({ added: fresh.length, skipped: cards.length - fresh.length });
});
