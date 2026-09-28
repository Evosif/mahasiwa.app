import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { Material } from "@/models/Material";
import { Report } from "@/models/Report";

const CATEGORIES = ["salah-fakta", "membingungkan", "kurang-lengkap", "lainnya"];

/** "Laporkan kesalahan": simpan laporan isi AI (catatan bab / soal) milik pengguna. */
export const POST = withAuth(async (req, session) => {
  const body = await req.json().catch(() => ({}));
  if (!isValidObjectId(body.materialId) || !(await Material.exists({ _id: body.materialId, userId: session.userId })))
    return jsonError("Materi tidak ditemukan", 404);
  const kind = body.kind === "soal" ? "soal" : "catatan";
  const ref = Number(body.ref);
  if (!Number.isInteger(ref) || ref < 0 || ref > 200) return jsonError("Bagian yang dilaporkan tidak valid");
  const category = CATEGORIES.includes(body.category) ? body.category : "lainnya";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) : "";
  await Report.create({ userId: session.userId, materialId: body.materialId, kind, ref, category, message, fixRequested: body.fix === true });
  track(session.userId, "lapor");
  return NextResponse.json({ ok: true });
});
