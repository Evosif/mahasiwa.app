import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { termInsight } from "@/lib/study";

export const maxDuration = 90;

/** "Pahami lebih dalam" satu istilah materi: `{ term }`. Hasil disimpan, jadi pembukaan berikutnya langsung tampil. */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const term = typeof body.term === "string" ? body.term.trim() : "";
  if (!term || term.length > 200) return jsonError("Istilah tidak valid");
  const insight = await termInsight(id, session.userId, term);
  if (!insight) return jsonError("Istilah tidak ditemukan di materi ini", 404);
  track(session.userId, "pahami-istilah");
  return NextResponse.json(insight);
});
