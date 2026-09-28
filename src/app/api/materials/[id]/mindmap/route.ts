import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { chapterMindMap } from "@/lib/study";

export const maxDuration = 300;

/** Mind map satu bab: `{ chapter }` (mulai 0). Peta tersimpan dipakai lagi; `force: true` = buat ulang dengan AI. */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const chapter = Number(body.chapter);
  if (!Number.isInteger(chapter) || chapter < 0 || chapter >= 200) return jsonError("Bab tidak valid");
  const tree = await chapterMindMap(id, session.userId, chapter, body.force === true);
  if (!tree) return jsonError("Materi atau bab tidak ditemukan", 404);
  track(session.userId, "mindmap");
  return NextResponse.json({ tree });
});
