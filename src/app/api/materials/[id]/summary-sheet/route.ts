import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { cheatSheet } from "@/lib/study";

export const maxDuration = 180;

/** Ringkasan Kilat materi (dibuat sekali lalu disimpan; `force: true` = buat ulang). */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const md = await cheatSheet(id, session.userId, body.force === true);
  if (md === null) return jsonError("Materi belum siap atau tidak ditemukan", 404);
  track(session.userId, "ringkasan-kilat");
  return NextResponse.json({ md });
});
