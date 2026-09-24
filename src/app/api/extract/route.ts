import { NextResponse } from "next/server";
import path from "node:path";
import { withAuth, jsonError } from "@/lib/api";
import { ALLOWED_EXT, MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, extractText } from "@/lib/extract";

/** Ambil teks dari file tanpa menyimpannya (dipakai untuk soal tugas). */
export const POST = withAuth(async (req) => {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return jsonError("File tidak ada");
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT.includes(ext as (typeof ALLOWED_EXT)[number])) return jsonError("Format belum didukung");
  if (file.size > MAX_UPLOAD_BYTES) return jsonError(`Ukuran file maksimal ${MAX_UPLOAD_MB} MB`);
  const text = await extractText(Buffer.from(await file.arrayBuffer()), file.name);
  return NextResponse.json({ text: text.slice(0, 30_000) });
});
