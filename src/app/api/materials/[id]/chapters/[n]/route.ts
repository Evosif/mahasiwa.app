import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { demoteHeadings, joinChapters, splitChapters } from "@/lib/chapters";
import { rewriteChapter } from "@/lib/study";
import { track } from "@/lib/track";
import { Material } from "@/models/Material";

export const maxDuration = 180;

/** Simpan isi satu bab yang diedit pengguna (Markdown dari editor), lalu susun ulang ringkasan. */
export const PATCH = withAuth<{ id: string; n: string }>(async (req, session, { id, n }) => {
  const body = await req.json();
  if (typeof body.body !== "string") return jsonError("Isi bab tidak valid");
  if (body.body.length > 100_000) return jsonError("Isi bab terlalu panjang");
  const m = await Material.findOne({ _id: id, userId: session.userId, status: "ready" }).select("summary");
  if (!m) return jsonError("Materi tidak ditemukan", 404);
  const { intro, chapters } = splitChapters(m.summary);
  const index = Number(n);
  if (!Number.isInteger(index) || !chapters[index]) return jsonError("Bab tidak ditemukan", 404);
  chapters[index] = { ...chapters[index], body: demoteHeadings(body.body) };
  m.summary = joinChapters(intro, chapters);
  await m.save();
  return NextResponse.json({ ok: true });
});

/**
 * Tulis ulang satu bab dengan gaya catatan terbaru (disesuaikan profil pengguna). Dipakai "Revisi dengan AI" dan
 * "Laporkan kesalahan": `feedback` = perintah/isi laporan yang harus diperbaiki.
 */
export const POST = withAuth<{ id: string; n: string }>(async (req, session, { id, n }) => {
  const index = Number(n);
  if (!Number.isInteger(index) || index < 0) return jsonError("Bab tidak ditemukan", 404);
  const input = await req.json().catch(() => ({}));
  const feedback = typeof input.feedback === "string" ? input.feedback.trim().slice(0, 1000) : undefined;
  const body = await rewriteChapter(id, session.userId, index, feedback || undefined);
  track(session.userId, "revisi-bab");
  return NextResponse.json({ body });
});
