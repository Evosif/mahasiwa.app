import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { duelView, settleDuels } from "@/lib/duel";
import { Duel, type DuelDoc } from "@/models/Duel";
import { Material } from "@/models/Material";

/** Keadaan duel untuk dipantau klien (skor & progres lawan secara langsung). */
export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  await settleDuels();
  const d = await Duel.findById(id).lean();
  if (!d || d.status === "cancelled") return jsonError("Duel tidak ditemukan", 404);
  const owner = !!(await Material.exists({ _id: d.materialId, userId: session.userId }));
  return NextResponse.json(await duelView(d as DuelDoc, session.userId, owner));
});

/** Penantang membatalkan (selama lawan belum bergabung) atau yang ditantang menolak. */
export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const res = await Duel.updateOne(
    {
      _id: id,
      status: "active",
      "players.1": { $exists: false },
      $or: [{ creatorId: session.userId }, { opponentId: session.userId }],
    },
    { $set: { status: "cancelled" } },
  );
  if (res.modifiedCount !== 1) return jsonError("Duel sudah dimulai lawan atau sudah ditutup", 409);
  return NextResponse.json({ ok: true });
});
