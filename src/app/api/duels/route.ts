import { NextResponse } from "next/server";
import { Types, isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { generateQuiz } from "@/lib/study";
import { splitChapters } from "@/lib/chapters";
import { resolveCampus } from "@/lib/campuses";
import { DUEL_COUNTS } from "@/lib/duel-rules";
import { playerIndex } from "@/lib/duel";
import { track } from "@/lib/track";
import { Duel } from "@/models/Duel";
import { Material } from "@/models/Material";
import { User } from "@/models/User";

export const maxDuration = 300;

const MAX_ACTIVE = 10; // tantangan buatanku yang belum dimainkan lawan

/**
 * Buat duel: `{ materialId, chapter (mulai 0; -1/null = semua bab), count: 5|10, open, opponentId? }`
 * atau tanding ulang `{ rematch: duelId }` (materi & pengaturan sama, lawan = pemain lain di duel itu).
 */
export const POST = withAuth(async (req, session) => {
  const body = await req.json().catch(() => ({}));
  const me = await User.findById(session.userId).select("universityCode university").lean();
  if (!me) return jsonError("Akun tidak ditemukan", 404);

  let materialId: string, chapters: number[], count: number, opponentId: string | null, open: boolean;
  if (body.rematch) {
    if (!isValidObjectId(body.rematch)) return jsonError("Duel tidak ditemukan", 404);
    const old = await Duel.findById(body.rematch).select("players materialId chapters count").lean();
    const k = old ? playerIndex(old, session.userId) : -1;
    if (!old || k < 0 || old.players.length < 2) return jsonError("Duel tidak ditemukan", 404);
    materialId = String(old.materialId);
    chapters = old.chapters ?? [];
    count = old.count ?? 5;
    opponentId = String(old.players[1 - k].userId);
    open = false;
  } else {
    if (!isValidObjectId(body.materialId)) return jsonError("Pilih materi dulu");
    const own = await Material.exists({ _id: body.materialId, userId: session.userId });
    if (!own) return jsonError("Materi tidak ditemukan", 404);
    materialId = String(body.materialId);
    chapters = Number.isInteger(body.chapter) && body.chapter >= 0 ? [body.chapter] : [];
    count = DUEL_COUNTS.includes(body.count) ? body.count : 5;
    opponentId = body.opponentId && isValidObjectId(body.opponentId) && body.opponentId !== session.userId ? String(body.opponentId) : null;
    if (opponentId && !(await User.exists({ _id: opponentId }))) return jsonError("Lawan tidak ditemukan", 404);
    open = !opponentId && !!body.open;
  }

  const m = await Material.findOne({ _id: materialId, status: "ready" }).select("title summary").lean();
  if (!m) return jsonError("Materi belum siap atau sudah dihapus", 404);
  const titles = splitChapters(m.summary ?? "").chapters.map((c) => c.title);
  chapters = chapters.filter((c) => titles[c]);

  const waiting = await Duel.countDocuments({ creatorId: session.userId, status: "active", "players.1": { $exists: false } });
  if (waiting >= MAX_ACTIVE) return jsonError("Masih ada 10 tantanganmu yang belum dijawab. Tunggu lawan atau batalkan salah satunya dulu.", 429);

  // Soal netral (tanpa profil penantang) supaya adil untuk lawan
  const questions = (await generateQuiz(materialId, { count, difficulty: "sedang", type: "pg", chapters })).filter(
    (q) => q.options.length === 4 && q.answerIndex >= 0 && q.answerIndex < 4,
  );
  if (questions.length < Math.min(count, 3)) return jsonError("AI gagal menyusun soal. Coba lagi.", 502);

  const duel = await Duel.create({
    creatorId: session.userId,
    opponentId: opponentId ? new Types.ObjectId(opponentId) : null,
    open,
    materialId,
    title: m.title,
    chapters,
    chapterLabel: chapters.length ? `Bab ${chapters[0] + 1}: ${titles[chapters[0]]}` : "Semua bab",
    count: questions.length,
    questions: questions.map((q) => ({ question: q.question, options: q.options, answerIndex: q.answerIndex, explanation: q.explanation, chapter: q.chapter })),
    players: [{ userId: session.userId, campusCode: resolveCampus(me.universityCode, me.university)?.code ?? "" }],
  });
  track(session.userId, body.rematch ? "duel-ulang" : "buat-duel");
  return NextResponse.json({ id: String(duel._id) });
});
