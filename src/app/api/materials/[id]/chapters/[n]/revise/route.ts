import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { track } from "@/lib/track";
import { reviseSelection } from "@/lib/study";

export const maxDuration = 90;

/** "Ubah dengan AI": tulis ulang teks yang diseleksi di catatan bab `n` (mulai 0) sesuai perintah. Hasil = usulan (belum disimpan). */
export const POST = withAuth<{ id: string; n: string }>(async (req, session, { id, n }) => {
  const index = Number(n);
  if (!Number.isInteger(index) || index < 0) return jsonError("Bab tidak ditemukan", 404);
  const body = await req.json().catch(() => ({}));
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const instruction = typeof body.instruction === "string" ? body.instruction.trim() : "";
  if (!text || !instruction) return jsonError("Pilih teks dan perintahnya dulu");
  if (text.length > 6000) return jsonError("Bagian yang dipilih terlalu panjang. Pilih bagian yang lebih pendek.");
  const markdown = await reviseSelection(id, session.userId, index, text, instruction.slice(0, 400));
  if (markdown === null) return jsonError("Materi atau bab tidak ditemukan", 404);
  track(session.userId, "ubah-seleksi");
  return NextResponse.json({ markdown });
});
