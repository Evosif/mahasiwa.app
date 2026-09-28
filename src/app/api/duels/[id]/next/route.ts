import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { playerIndex, serveQuestion } from "@/lib/duel";
import { Duel } from "@/models/Duel";

/** Soal berikutnya untukku (tanpa kunci). Memuat ulang halaman tidak mengulang waktunya. */
export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const d = await Duel.findById(id).select("players").lean();
  const k = d ? playerIndex(d, session.userId) : -1;
  if (k < 0) return jsonError("Kamu bukan pemain duel ini", 403);
  const q = await serveQuestion(id, k);
  if ("closed" in q) return jsonError("Duel sudah ditutup", 409);
  return NextResponse.json(q);
});
