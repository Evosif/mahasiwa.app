import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { awardXp, XP } from "@/lib/xp";
import { Quiz, QuizAttempt } from "@/models/Quiz";

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const quiz = await Quiz.findOne({ _id: id, userId: session.userId }).lean();
  if (!quiz) return jsonError("Kuis tidak ditemukan", 404);
  const { answers } = await req.json();
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) return jsonError("Jawaban tidak lengkap");
  const score = quiz.questions.reduce((s, q, i) => s + (q.answerIndex === answers[i] ? 1 : 0), 0);
  await QuizAttempt.create({ quizId: id, userId: session.userId, answers, score, total: quiz.questions.length });
  await awardXp(session.userId, score * XP.quizPerCorrect);
  return NextResponse.json({ score, total: quiz.questions.length, xp: score * XP.quizPerCorrect });
});
