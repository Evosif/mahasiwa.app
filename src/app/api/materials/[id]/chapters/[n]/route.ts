import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { rewriteChapter, saveChapterBody } from "@/lib/study";
import { track } from "@/lib/track";

export const maxDuration = 180;

/**
 * Simpan isi satu bab yang diedit pengguna (Markdown dari editor). `title` = judul bab yang sedang dibuka: bila daftar
 * bab sudah diubah di tab lain (nomor ini kini bab lain), penyimpanan ditolak supaya tidak menimpa bab yang salah.
 */
export const PATCH = withAuth<{ id: string; n: string }>(async (req, session, { id, n }) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.body !== "string") return jsonError("Isi bab tidak valid");
  if (body.body.length > 100_000) return jsonError("Isi bab terlalu panjang");
  const index = Number(n);
  if (!Number.isInteger(index) || index < 0) return jsonError("Bab tidak ditemukan", 404);
  const saved = await saveChapterBody(id, session.userId, index, typeof body.title === "string" ? body.title : undefined, body.body);
  if (saved === "missing") return jsonError("Bab tidak ditemukan", 404);
  if (saved === "moved") return jsonError("Daftar bab sudah berubah. Muat ulang halaman lalu coba lagi.", 409);
  if (saved === "busy") return jsonError("Catatan sedang diperbarui. Coba lagi.", 503);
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
