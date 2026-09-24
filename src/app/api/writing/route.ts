import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { LANGUAGES, reviewEssay, TASK_TYPES } from "@/lib/english";
import { userProfilePrompt } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { Essay } from "@/models/EnglishLab";

export const maxDuration = 120;

const Body = z.object({
  taskType: z.enum(TASK_TYPES.map((t) => t.key) as [string, ...string[]]).default("bebas"),
  language: z.enum(LANGUAGES.map((l) => l.key) as [string, ...string[]]).default("id"),
  prompt: z.string().trim().max(2000).default(""),
  text: z.string().trim().min(80, "Tulisan minimal ±15 kata").max(30_000, "Tulisan terlalu panjang (maks ±5.000 kata) — cek per bab saja"),
});

export const POST = withAuth(async (req, session) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { taskType, language, prompt, text } = parsed.data;
  const feedback = await reviewEssay(taskType, language, prompt, text, await userProfilePrompt(session.userId));
  const essay = await Essay.create({
    userId: session.userId,
    taskType,
    language,
    prompt,
    text,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    feedback,
  });
  await awardXp(session.userId, XP.essay);
  return NextResponse.json({ id: String(essay._id) });
});
