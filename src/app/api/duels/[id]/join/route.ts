import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { resolveCampus } from "@/lib/campuses";
import { playerIndex } from "@/lib/duel";
import { track } from "@/lib/track";
import { Duel } from "@/models/Duel";
import { User } from "@/models/User";

/** Terima tantangan: jadi pemain kedua (tantangan langsung hanya untuk yang ditantang). */
export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const d = await Duel.findById(id).select("players status").lean();
  if (!d || d.status === "cancelled") return jsonError("Duel tidak ditemukan", 404);
  if (playerIndex(d, session.userId) >= 0) return NextResponse.json({ ok: true });
  const me = await User.findById(session.userId).select("universityCode university").lean();
  const res = await Duel.updateOne(
    {
      _id: id,
      status: "active",
      "players.1": { $exists: false },
      creatorId: { $ne: session.userId },
      $or: [{ opponentId: null }, { opponentId: session.userId }],
    },
    {
      $push: {
        players: {
          userId: session.userId,
          campusCode: resolveCampus(me?.universityCode, me?.university)?.code ?? "",
          pos: 0, qFor: -1, answers: [], points: [], score: 0, xp: 0,
        },
      },
      $set: { opponentId: session.userId },
    },
  );
  if (res.modifiedCount !== 1) return jsonError("Tantangan ini sudah diterima orang lain atau sudah ditutup", 409);
  track(session.userId, "terima-duel");
  return NextResponse.json({ ok: true });
});
