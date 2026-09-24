import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { LessonPlan } from "@/models/EnglishLab";

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await LessonPlan.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
