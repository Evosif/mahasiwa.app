import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { ChatThread } from "@/models/ChatThread";

/** Isi satu percakapan (dipakai panel Tanya AI saat memilih percakapan lama). */
export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const t = await ChatThread.findOne({ _id: id, userId: session.userId }).select("title messages").lean();
  if (!t) return jsonError("Percakapan tidak ditemukan", 404);
  return NextResponse.json({ title: t.title ?? "", messages: t.messages.map((m) => ({ role: m.role, content: m.content ?? "" })) });
});

export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await ChatThread.deleteOne({ _id: id, userId: session.userId });
  return NextResponse.json({ ok: true });
});
