import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { SLIDE_THEMES } from "@/lib/themes";
import { Presentation } from "@/models/Presentation";

const Body = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  theme: z.enum(Object.keys(SLIDE_THEMES) as [string, ...string[]]).optional(),
  slides: z
    .array(z.object({ title: z.string().max(300), bullets: z.array(z.string().max(500)).max(12), notes: z.string().max(3000) }))
    .min(1)
    .max(40)
    .optional(),
});

export const PUT = withAuth<{ id: string }>(async (req, session, { id }) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const p = await Presentation.findOneAndUpdate({ _id: id, userId: session.userId }, parsed.data);
  if (!p) return jsonError("Presentasi tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await Presentation.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
