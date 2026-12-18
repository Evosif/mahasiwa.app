import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { awardXp, XP } from "@/lib/xp";
import { blankMatches } from "@/lib/quiz";
import { Quiz, QuizAttempt } from "@/models/Quiz";

type Q = { options?: string[]; answerIndex?: number; answer?: string; accepted?: string[] };

/**
 * Nilai jawaban kuis. Jawaban: nomor opsi (pilihan ganda / benar-salah) atau teks (isi titik-titik).
 * XP hanya untuk PENINGKATAN: percobaan pertama dapat XP per jawaban benar, mengulang hanya dapat XP dari jawaban benar
 * di atas nilai terbaik sebelumnya (mengulang tetap dicatat untuk belajar, tapi XP tidak bisa digiling).
 */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const quiz = await Quiz.collection.findOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) });
  if (!quiz) return jsonError("Kuis tidak ditemukan", 404);
  const questions = (quiz.questions ?? []) as Q[];
  const body = await req.json().catch(() => null);
  const answers = body && typeof body === "object" ? (body as { answers?: unknown }).answers : null;
  if (!Array.isArray(answers) || answers.length !== questions.length) return jsonError("Jawaban tidak lengkap");
  const correct = questions.map((q, i) =>
    q.answer ? typeof answers[i] === "string" && blankMatches(answers[i], q.answer, q.accepted) : q.answerIndex === answers[i],
  );
  const score = correct.filter(Boolean).length;
  const best = await QuizAttempt.collection
    .find({ quizId: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) }, { projection: { score: 1 } })
    .sort({ score: -1 })
    .limit(1)
    .next();
  const xp = Math.max(0, score - (typeof best?.score === "number" ? best.score : 0)) * XP.quizPerCorrect;
  const clean = answers.map((a: unknown) => (typeof a === "string" ? a.slice(0, 200) : typeof a === "number" ? a : null));
  const now = new Date();
  await QuizAttempt.collection.insertOne({
    quizId: new Types.ObjectId(id),
    userId: new Types.ObjectId(session.userId),
    answers: clean,
    score,
    total: questions.length,
    createdAt: now,
    updatedAt: now,
  });
  const status = xp > 0 ? await awardXp(session.userId, xp) : null;
  track(session.userId, "kuis-selesai");
  return NextResponse.json({ score, total: questions.length, xp, correct, status });
});
