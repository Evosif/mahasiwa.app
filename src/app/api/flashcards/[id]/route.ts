import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { Flashcard } from "@/models/Flashcard";

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await Flashcard.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
