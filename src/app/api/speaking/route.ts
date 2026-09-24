import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { transcribe } from "@/lib/ai";
import { SPEAKING_MODES, speakingFeedback, speakingQuestion } from "@/lib/english";
import { userProfilePrompt } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { Speaking } from "@/models/EnglishLab";

export const maxDuration = 120;

/** GET ?mode=… → soal latihan baru. */
export const GET = withAuth(async (req) => {
  const mode = new URL(req.url).searchParams.get("mode") ?? "daily";
  return NextResponse.json({ question: await speakingQuestion(mode) });
});

/** POST multipart: audio, question, mode, duration → transkrip + feedback. */
export const POST = withAuth(async (req, session) => {
  const form = await req.formData();
  const audio = form.get("audio");
  const question = String(form.get("question") ?? "").slice(0, 2000);
  const mode = String(form.get("mode") ?? "daily");
  const duration = Math.min(Number(form.get("duration")) || 0, 600);
  if (!(audio instanceof File) || audio.size === 0) return jsonError("Rekaman tidak ditemukan");
  if (audio.size > 24 * 1024 * 1024) return jsonError("Rekaman terlalu panjang");
  if (!SPEAKING_MODES.some((m) => m.key === mode)) return jsonError("Mode tidak valid");

  const { text, duration: stt } = await transcribe(audio);
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 5) return jsonError("Suara kurang jelas atau terlalu singkat. Coba bicara minimal 20–30 detik dengan mikrofon lebih dekat.");

  const seconds = stt || duration;
  const feedback = await speakingFeedback(question, text, seconds, await userProfilePrompt(session.userId));
  const doc = await Speaking.create({ userId: session.userId, mode, question, transcript: text, duration: seconds, feedback });
  await awardXp(session.userId, XP.speaking);
  return NextResponse.json({ id: String(doc._id) });
});
