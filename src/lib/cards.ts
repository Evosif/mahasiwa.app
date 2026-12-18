import { summarySnippet } from "@/lib/chapters";

/**
 * Data kartu materi & koleksi prediksi soal (Dashboard, Prediksi Soal Ujian, halaman mata kuliah).
 * Ambil dokumen dengan `.select(..._FIELDS).lean()`, lalu ubah dengan `toMaterialCard` / `toPredictionCard`.
 */

export type MaterialCard = {
  id: string;
  title: string;
  subject: string;
  type: "Dokumen" | "Foto" | "Teks" | "YouTube";
  /** Jenis berkas untuk lencana flat di kartu (FormatBadge): pdf/word/ppt dari ekstensi, selain itu dari `type`. */
  format: "pdf" | "word" | "ppt" | "foto" | "youtube" | "teks";
  status: string;
  snippet: string;
  chapters: number;
  createdAt: string;
};

export const MATERIAL_CARD_FIELDS = "title subject status createdAt fileName mimeType youtube.videoId summary";

type MaterialRow = {
  _id: unknown;
  title: string;
  subject?: string | null;
  status: string;
  createdAt: Date;
  fileName?: string | null;
  mimeType?: string | null;
  youtube?: { videoId?: string | null } | null;
  summary?: string | null;
};

function formatOf(type: MaterialCard["type"], fileName?: string | null): MaterialCard["format"] {
  if (type === "YouTube") return "youtube";
  if (type === "Foto") return "foto";
  if (type === "Teks") return "teks";
  const ext = fileName?.toLowerCase().split(".").pop() ?? "";
  return ext === "pdf" ? "pdf" : ext === "doc" || ext === "docx" ? "word" : ext === "ppt" || ext === "pptx" ? "ppt" : "teks";
}

export function toMaterialCard(m: MaterialRow): MaterialCard {
  const type: MaterialCard["type"] = m.youtube?.videoId ? "YouTube" : !m.fileName ? "Teks" : m.mimeType?.startsWith("image/") ? "Foto" : "Dokumen";
  return {
    id: String(m._id),
    title: m.title,
    subject: m.subject || "",
    type,
    format: formatOf(type, m.fileName),
    status: m.status,
    snippet: summarySnippet(m.summary ?? ""),
    chapters: (m.summary?.match(/^##\s/gm) ?? []).length,
    createdAt: new Date(m.createdAt).toISOString(),
  };
}

export type PredictionCard = {
  id: string;
  title: string;
  subject: string;
  status: string;
  questions: number;
  files: number;
  topics: string[];
  createdAt: string;
};

export const PREDICTION_CARD_FIELDS = "title subject status sources items.topic createdAt";

type PredictionRow = {
  _id: unknown;
  title: string;
  subject?: string | null;
  status: string;
  createdAt: Date;
  sources?: unknown[] | null;
  items?: { topic?: string | null }[] | null;
};

export function toPredictionCard(p: PredictionRow): PredictionCard {
  return {
    id: String(p._id),
    title: p.title,
    subject: p.subject ?? "",
    status: p.status,
    questions: p.items?.length ?? 0,
    files: p.sources?.length ?? 0,
    topics: [...new Set((p.items ?? []).map((i) => i.topic ?? "").filter(Boolean))].slice(0, 4),
    createdAt: new Date(p.createdAt).toISOString(),
  };
}
