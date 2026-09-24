import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { Speaking } from "@/models/EnglishLab";

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await Speaking.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
