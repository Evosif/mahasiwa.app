import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { ChatThread } from "@/models/ChatThread";

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await ChatThread.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
