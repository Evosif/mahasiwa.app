import "server-only";
import path from "node:path";
import { readFile, stat } from "node:fs/promises";
import { memo } from "./memo";

/** Jenis penampil halaman Dokumen menurut ekstensi file asli. */
export type ViewKind = "pdf" | "slides" | "docx" | "image" | "audio" | "text" | "other";

const KIND: Record<string, ViewKind> = {
  ".pdf": "pdf",
  ".pptx": "slides",
  ".docx": "docx",
  ".png": "image",
  ".jpg": "image",
  ".jpeg": "image",
  ".webp": "image",
  ".avif": "image",
  ".mp3": "audio",
  ".m4a": "audio",
  ".wav": "audio",
  ".ogg": "audio",
  ".webm": "audio",
  ".flac": "audio",
  ".txt": "text",
  ".md": "text",
};
export const viewKind = (file: string) => KIND[path.extname(file).toLowerCase()] ?? "other";

const key = async (file: string) => `${file}:${(await stat(file)).mtimeMs}`;

/** DOCX → HTML (mammoth; gambar ikut sebagai data URI), di-cache 10 menit. Ditampilkan di iframe ber-sandbox. */
export async function docxHtml(file: string) {
  return memo(`docx:${await key(file)}`, 10 * 60_000, async () => {
    const mammoth = await import("mammoth");
    return (await mammoth.convertToHtml({ buffer: await readFile(file) })).value;
  });
}

/** Isi TXT/MD (maks. ±400 ribu karakter). */
export async function textContent(file: string) {
  return (await readFile(file, "utf8")).slice(0, 400_000);
}
