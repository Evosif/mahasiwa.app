import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { answerQuestion, playerIndex } from "@/lib/duel";
import { Duel } from "@/models/Duel";

/** Jawab satu soal: `{ i, choice }` (choice -1 = waktu habis). */
export const POST = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const i = Number(body.i);
  const choice = Number.isInteger(body.choice) && body.choice >= 0 && body.choice < 4 ? body.choice : -1;
  if (!Number.isInteger(i) || i < 0) return jsonError("Soal tidak valid");
  const d = await Duel.findById(id).select("players").lean();
  const k = d ? playerIndex(d, session.userId) : -1;
  if (k < 0) return jsonError("Kamu bukan pemain duel ini", 403);
  const res = await answerQuestion(id, k, i, choice);
  if ("error" in res) return jsonError(res.error ?? "Gagal menyimpan jawaban", 409);
  return NextResponse.json(res);
});
