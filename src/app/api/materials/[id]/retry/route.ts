import { NextResponse, after } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { processMaterial } from "@/lib/study";
import { Material } from "@/models/Material";

export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOneAndUpdate({ _id: id, userId: session.userId }, { status: "processing", error: null });
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  after(() => processMaterial(id));
  return NextResponse.json({ ok: true });
});
