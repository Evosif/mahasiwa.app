import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { generateQuiz } from "@/lib/study";
import { QUIZ_TYPES, type QuizType } from "@/lib/quiz";
import { Material } from "@/models/Material";
import { Quiz } from "@/models/Quiz";

export const maxDuration = 300;

/** Buat kuis: `{ count, difficulty, type: "pg"|"bs"|"isian", chapters: number[] }` (bab mulai 0; kosong = semua bab). */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId, status: "ready" }).select("title").lean();
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const count = Math.min(Math.max(Number(body.count) || 10, 3), 30);
  const difficulty = ["mudah", "sedang", "sulit"].includes(body.difficulty) ? body.difficulty : "sedang";
  const type: QuizType = QUIZ_TYPES.some((t) => t.key === body.type) ? body.type : "pg";
  const chapters = Array.isArray(body.chapters)
    ? [...new Set<number>(body.chapters.filter((n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 200))].sort((a, b) => a - b)
    : [];
  const questions = await generateQuiz(id, { count, difficulty, type, chapters }, session.userId);
  if (!questions.length) return jsonError("AI gagal menyusun soal. Coba lagi.", 502);
  // Lewat driver: field baru (jenis, bab, kunci isian) tetap tersimpan walau schema di server dev masih versi lama
  const now = new Date();
  const { insertedId } = await Quiz.collection.insertOne({
    userId: new Types.ObjectId(session.userId),
    materialId: new Types.ObjectId(id),
    title: `Kuis ${m.title}`,
    difficulty,
    type,
    chapters,
    questions,
    createdAt: now,
    updatedAt: now,
  });
  track(session.userId, "buat-kuis");
  return NextResponse.json({ id: String(insertedId) });
});
