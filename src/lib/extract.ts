import "server-only";
import path from "node:path";

import { AUDIO_EXT } from "./limits";
import { transcribe } from "./ai";

export { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB, MAX_AUDIO_BYTES, MAX_AUDIO_MB, AUDIO_EXT } from "./limits";

export const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".avif", ".webp"] as const;
export const ALLOWED_EXT = [".pdf", ".docx", ".pptx", ".txt", ".md", ...IMAGE_EXT, ...AUDIO_EXT] as const;
export const isAudio = (ext: string) => (AUDIO_EXT as readonly string[]).includes(ext);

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

  if (process.env.MISTRAL_API_KEY) {
    try {
      return normalize(await mistralOCR(buffer, fileName, ext));
    } catch (err) {
      // Gambar hanya bisa dibaca lewat OCR; dokumen masih bisa pakai parser lokal.
      if ((IMAGE_EXT as readonly string[]).includes(ext)) throw err;
      console.error("Mistral OCR gagal, pakai parser lokal:", err);
    }
  } else if ((IMAGE_EXT as readonly string[]).includes(ext)) {
    throw new Error("Membaca gambar butuh MISTRAL_API_KEY");
  }
  return normalize(await localExtract(buffer, ext));
}

// ---- Mistral OCR: PDF/DOCX/PPTX/gambar → Markdown (termasuk scan & tulisan di foto) ----

const MISTRAL = "https://api.mistral.ai/v1";
const INLINE_LIMIT = 20 * 1024 * 1024; // di atas ini, unggah lewat Files API

async function mistral<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(MISTRAL + url, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`, ...init.headers },
    signal: AbortSignal.timeout(5 * 60 * 1000),
  });
  if (!res.ok) throw new Error(`Mistral ${url} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json() as Promise<T>;
}

async function mistralOCR(buffer: Buffer, fileName: string, ext: string) {
  const mime = MIME[ext];
  const isImage = mime.startsWith("image/");
  let uploadedId: string | null = null;
  try {
    let url: string;
    if (buffer.length <= INLINE_LIMIT) {
      url = `data:${mime};base64,${buffer.toString("base64")}`;
    } else {
      const form = new FormData();
      form.set("purpose", "ocr");
      form.set("file", new Blob([new Uint8Array(buffer)], { type: mime }), fileName);
      uploadedId = (await mistral<{ id: string }>("/files", { method: "POST", body: form })).id;
      url = (await mistral<{ url: string }>(`/files/${uploadedId}/url?expiry=1`, { method: "GET" })).url;
    }
    const result = await mistral<{ pages: { index: number; markdown: string }[] }>("/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.MISTRAL_OCR_MODEL ?? "mistral-ocr-latest",
        document: isImage ? { type: "image_url", image_url: url } : { type: "document_url", document_url: url },
      }),
    });
    return result.pages
      .sort((a, b) => a.index - b.index)
      .map((p) => p.markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "")) // buang referensi gambar
      .join("\n\n");
  } finally {
    if (uploadedId) await mistral(`/files/${uploadedId}`, { method: "DELETE" }).catch(() => {});
  }
}

// ---- Parser lokal (cadangan) ----

async function localExtract(buffer: Buffer, ext: string) {
  if (ext === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      return (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  }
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
