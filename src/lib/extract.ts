import "server-only";
import path from "node:path";

import { AUDIO_EXT } from "./limits";
import { canReadImages, readImage, transcribe } from "./ai";

export { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, MAX_AUDIO_BYTES, MAX_AUDIO_MB } from "./limits";

const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".avif", ".webp"] as const;
export const ALLOWED_EXT = [".pdf", ".docx", ".pptx", ".txt", ".md", ...IMAGE_EXT, ...AUDIO_EXT] as const;
export const isAudio = (ext: string) => (AUDIO_EXT as readonly string[]).includes(ext);
const isImage = (ext: string) => (IMAGE_EXT as readonly string[]).includes(ext);

const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
  ".flac": "audio/flac",
};

export async function extractText(buffer: Buffer, fileName: string): Promise<string> {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".txt" || ext === ".md") return normalize(buffer.toString("utf8"));
  if (!MIME[ext]) throw new Error("Format file tidak didukung");
  // Rekaman kuliah: ubah ucapan jadi teks, lalu diproses seperti materi lain
  if (isAudio(ext)) return normalize(await transcribe(buffer, fileName, MIME[ext]));

  if (isImage(ext)) {
    if (!canReadImages()) throw new Error("Pembaca gambar sedang tidak tersedia");
    const text = await readPicture(buffer);
    if (!text.trim()) throw new Error("Tidak ada tulisan yang terbaca di gambar");
    return normalize(text);
  }
  return normalize(await localExtract(buffer, ext));
}

// ---- Membaca gambar lewat AI (foto & halaman PDF hasil scan; sejak 2026-12-18 menggantikan Mistral OCR) ----

/** Sisi terpanjang gambar yang dikirim ke AI: cukup tajam untuk tulisan, tetap di bawah batas ±4 MB base64. */
const IMAGE_MAX_SIDE = 2000;

/** Putar sesuai EXIF, perkecil, dan ubah ke JPEG (sekaligus menangani AVIF/WebP), lalu baca teksnya. */
async function readPicture(buffer: Buffer | Uint8Array) {
  const sharp = (await import("sharp")).default;
  const jpeg = await sharp(buffer)
    .rotate()
    .resize({ width: IMAGE_MAX_SIDE, height: IMAGE_MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 85 })
    .toBuffer();
  return readImage(jpeg, "image/jpeg");
}

/** Halaman PDF dengan teks sesedikit ini dianggap hasil scan/foto dan dibaca sebagai gambar. */
const SCAN_MIN_CHARS = 40;
/** Batas halaman scan yang dibaca AI per file (biaya & waktu); sisanya memakai teks bawaan PDF. */
const MAX_SCAN_PAGES = 60;
/** Halaman yang dibaca bersamaan. */
const SCAN_CONCURRENCY = 4;

async function extractPdf(buffer: Buffer) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    const scanned = result.pages.filter((p) => p.text.replace(/\s+/g, "").length < SCAN_MIN_CHARS).map((p) => p.num);
    if (!scanned.length || !canReadImages()) return result.text;

    const read = new Map<number, string>();
    const todo = scanned.slice(0, MAX_SCAN_PAGES);
    for (let i = 0; i < todo.length; i += SCAN_CONCURRENCY) {
      const batch = todo.slice(i, i + SCAN_CONCURRENCY);
      const shots = await parser.getScreenshot({ partial: batch, desiredWidth: IMAGE_MAX_SIDE, imageBuffer: true, imageDataUrl: false });
      await Promise.all(
        shots.pages.map(async (s) => {
          try {
            read.set(s.pageNumber, await readPicture(s.data));
          } catch (err) {
            // Satu halaman gagal dibaca tidak boleh menggagalkan seluruh materi.
            console.error(`[extract] gagal membaca halaman PDF ${s.pageNumber}:`, err instanceof Error ? err.message : err);
          }
        }),
      );
    }
    return result.pages.map((p) => read.get(p.num) || p.text).join("\n\n");
  } finally {
    await parser.destroy();
  }
}

// ---- Parser lokal ----

async function localExtract(buffer: Buffer, ext: string) {
  if (ext === ".pdf") return extractPdf(buffer);
  if (ext === ".docx") {
    const mammoth = await import("mammoth");
    return (await mammoth.extractRawText({ buffer })).value;
  }
  if (ext === ".pptx") {
    const { OfficeParser } = await import("officeparser");
    const ast = await OfficeParser.parseOffice(buffer);
    return (await ast.to("text")).value as string;
  }
  throw new Error("Format file tidak didukung");
}

function normalize(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
