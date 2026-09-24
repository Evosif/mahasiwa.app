import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { generateQuiz } from "@/lib/study";
import { Material } from "@/models/Material";
import { Quiz } from "@/models/Quiz";

export const maxDuration = 300;

export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId, status: "ready" }).select("title").lean();
  if (!m) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const count = Math.min(Math.max(Number(body.count) || 10, 3), 30);
  const difficulty = ["mudah", "sedang", "sulit"].includes(body.difficulty) ? body.difficulty : "sedang";
  const questions = await generateQuiz(id, count, difficulty);
  const quiz = await Quiz.create({
    userId: session.userId,
    materialId: id,
    title: `Kuis ${m.title}`,
    difficulty,
    questions,
  });
  return NextResponse.json({ id: String(quiz._id) });
});
