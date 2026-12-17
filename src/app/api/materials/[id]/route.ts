import { NextResponse } from "next/server";
import { unlink } from "node:fs/promises";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { awardXp, XP } from "@/lib/xp";
import { track } from "@/lib/track";
import { ensureCourse } from "@/lib/courses";
import { isReadable, splitChapters } from "@/lib/chapters";
import { STALE_MS, STALLED_ERROR, publicProcessError } from "@/lib/study";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { Flashcard } from "@/models/Flashcard";
import { Quiz, QuizAttempt } from "@/models/Quiz";
import { ChatThread } from "@/models/ChatThread";
import { MindMap } from "@/models/MindMap";
import { TermInsight } from "@/models/TermInsight";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId }).select("status error title progress updatedAt").lean();
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  // Proses latar hilang (server dimulai ulang): tandai gagal supaya pengguna bisa "Coba lagi", bukan menunggu selamanya
  if (m.status === "processing" && m.updatedAt && Date.now() - new Date(m.updatedAt).getTime() > STALE_MS) {
    await Material.updateOne({ _id: id, userId: session.userId, status: "processing" }, { $set: { status: "error", error: STALLED_ERROR }, $unset: { progress: 1 } });
    return NextResponse.json({ status: "error", error: STALLED_ERROR, title: m.title });
  }
  return NextResponse.json({ status: m.status, error: m.status === "error" ? publicProcessError(m.error) : undefined, title: m.title, progress: m.status === "processing" ? m.progress : undefined });
});

export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return jsonError("Data tidak valid");
  const body = raw as Record<string, unknown>;
  // Tandai bab selesai dibaca: hanya bab yang ada & berisi (bab kosong/pendek tidak dihitung, supaya progres & XP jujur).
  // Lewat driver langsung agar tetap tersimpan walau schema di server dev masih versi lama.
  const readChapter = body.readChapter;
  if (typeof readChapter === "number" && Number.isInteger(readChapter) && readChapter >= 0) {
    const filter = { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) };
    const m = await Material.collection.findOne(filter, { projection: { summary: 1 } });
    if (!m) return jsonError("Materi tidak ditemukan", 404);
    const chapter = splitChapters(m.summary ?? "").chapters[readChapter];
    if (!chapter || !isReadable(chapter)) return NextResponse.json({ ok: true, counted: false });
    const res = await Material.collection.updateOne(filter, { $addToSet: { readChapters: readChapter } });
    // Membaca bab juga menjaga streak (XP kecil, hanya saat bab baru pertama kali selesai)
    if (res.modifiedCount) {
      await awardXp(session.userId, XP.chapter);
      track(session.userId, "bab-selesai");
    }
    return NextResponse.json({ ok: true });
  }
  const update: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) update.title = body.title.trim().slice(0, 150);
  if (typeof body.subject === "string") update.subject = await ensureCourse(session.userId, body.subject);
  const m = await Material.findOneAndUpdate({ _id: id, userId: session.userId }, update);
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  // Daftar file dibaca lewat driver (field `files` bisa belum dikenal schema server dev yang lama).
  const raw = await Material.collection.findOne(
    { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) },
    { projection: { filePath: 1, files: 1 } },
  );
  const m = await Material.findOneAndDelete({ _id: id, userId: session.userId });
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  const paths = new Set([raw?.filePath, ...((raw?.files ?? []) as { path?: string }[]).map((f) => f.path)].filter((p): p is string => !!p));
  const quizIds = (await Quiz.find({ materialId: id, userId: session.userId }).select("_id").lean()).map((q) => q._id);
  await Promise.all([
    Chunk.deleteMany({ materialId: id }),
    Flashcard.deleteMany({ materialId: id, userId: session.userId }),
    QuizAttempt.deleteMany({ quizId: { $in: quizIds }, userId: session.userId }),
    Quiz.deleteMany({ materialId: id, userId: session.userId }),
    ChatThread.deleteMany({ materialId: id, userId: session.userId }),
    MindMap.deleteMany({ materialId: id, userId: session.userId }),
    TermInsight.deleteMany({ materialId: id, userId: session.userId }),
    ...[...paths].map((p) => unlink(p).catch(() => {})),
  ]);
  return NextResponse.json({ ok: true });
});
