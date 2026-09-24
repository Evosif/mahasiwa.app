import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { generateSlides } from "@/lib/study";
import { isTheme } from "@/lib/themes";
import { awardXp, XP } from "@/lib/xp";
import { Material } from "@/models/Material";
import { Presentation } from "@/models/Presentation";

export const maxDuration = 300;

export const POST = withAuth(async (req, session) => {
  const body = await req.json();
  let topic = String(body.topic ?? "").trim();
  let materialId: string | undefined;
  if (body.materialId) {
    if (!isValidObjectId(body.materialId)) return jsonError("Materi tidak ditemukan", 404);
    const m = await Material.findOne({ _id: body.materialId, userId: session.userId, status: "ready" }).select("title").lean();
    if (!m) return jsonError("Materi tidak ditemukan atau belum siap", 404);
    materialId = body.materialId;
    if (!topic) topic = m.title;
  }
  if (!topic) return jsonError("Isi topik presentasi atau pilih materi");
  const count = Math.min(Math.max(Number(body.count) || 10, 5), 20);
  const audience = String(body.audience || "mahasiswa dan dosen di kelas").slice(0, 200);
  const deck = await generateSlides({ topic, materialId, count, audience });
  const p = await Presentation.create({
    userId: session.userId,
    materialId,
    topic,
    title: deck.title,
    theme: isTheme(body.theme) ? body.theme : "biru",
    slides: deck.slides,
  });
  await awardXp(session.userId, XP.presentation);
  return NextResponse.json({ id: String(p._id) });
});
