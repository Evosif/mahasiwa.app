import { NextResponse } from "next/server";
import { unlink } from "node:fs/promises";
import { withAuth, jsonError } from "@/lib/api";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { Flashcard } from "@/models/Flashcard";
import { Quiz, QuizAttempt } from "@/models/Quiz";
import { ChatThread } from "@/models/ChatThread";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId }).select("status error title").lean();
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  return NextResponse.json({ status: m.status, error: m.error, title: m.title });
});

export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json();
  const update: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) update.title = body.title.trim().slice(0, 150);
  if (typeof body.subject === "string") update.subject = body.subject.trim().slice(0, 80);
  const m = await Material.findOneAndUpdate({ _id: id, userId: session.userId }, update);
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOneAndDelete({ _id: id, userId: session.userId });
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  const quizIds = (await Quiz.find({ materialId: id }).select("_id").lean()).map((q) => q._id);
  await Promise.all([
    Chunk.deleteMany({ materialId: id }),
    Flashcard.deleteMany({ materialId: id, userId: session.userId }),
    QuizAttempt.deleteMany({ quizId: { $in: quizIds } }),
    Quiz.deleteMany({ materialId: id }),
    ChatThread.deleteMany({ materialId: id, userId: session.userId }),
    m.filePath ? unlink(m.filePath).catch(() => {}) : null,
  ]);
  return NextResponse.json({ ok: true });
});
