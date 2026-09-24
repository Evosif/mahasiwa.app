import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { chatStream } from "@/lib/ai";
import { APPROACHES, GRADES, lessonPlanMessages } from "@/lib/english";
import { userProfilePrompt } from "@/lib/study";
import { awardXp, XP } from "@/lib/xp";
import { LessonPlan } from "@/models/EnglishLab";

export const maxDuration = 180;

const Body = z.object({
  grade: z.enum(GRADES as [string, ...string[]]),
  topic: z.string().trim().min(3, "Isi topik/materi").max(200),
  subject: z.string().trim().min(2, "Isi mata pelajaran").max(60),
  approach: z.enum(APPROACHES as [string, ...string[]]),
  duration: z.string().trim().min(2).max(40),
  meetings: z.coerce.number().int().min(1).max(4),
  notes: z.string().trim().max(1000).default(""),
});

/** Buat modul ajar: stream Markdown; header `X-Id` berisi id dokumen yang disimpan setelah selesai. */
export const POST = withAuth(async (req, session) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const input = parsed.data;
  const plan = await LessonPlan.create({
    userId: session.userId,
    title: input.topic,
    grade: input.grade,
    topic: input.topic,
    subject: input.subject,
    approach: input.approach,
    duration: `${input.duration} × ${input.meetings} pertemuan`,
    content: "",
  });
  const id = String(plan._id);
  const stream = await chatStream(
    lessonPlanMessages(input, await userProfilePrompt(session.userId)),
    async (full) => {
      const title = full.match(/^#\s*Modul Ajar\s*[—-]\s*(.+)$/m)?.[1]?.trim();
      await LessonPlan.updateOne({ _id: id }, { content: full, ...(title ? { title } : {}) });
      await awardXp(session.userId, XP.lessonPlan);
    },
    { maxTokens: 12000, temperature: 0.5 },
  );
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Id": id, "Cache-Control": "no-cache" } });
});
