import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { Essay } from "@/models/EnglishLab";

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await Essay.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
