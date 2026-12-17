import "server-only";
import { Types } from "mongoose";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { PublicError } from "../errors";
import { STALLED_ERROR } from "../maintenance";
import { noteSettingsPrompt, type NoteSettings } from "../note-settings";
import { normalizeMath } from "../chapters";

export const MAX_CONTEXT = 60_000; // karakter materi yang dikirim ke AI sekaligus

export const SYSTEM_BASE =
  "Kamu adalah asisten belajar mahasiswa.app untuk mahasiswa Indonesia dari semua jurusan. Selalu gunakan Bahasa Indonesia yang jelas, akurat, dan mudah dipahami. Jangan mengarang fakta yang tidak ada di materi.";

// Untuk keluaran JSON (kuis, flashcard, prediksi): profil murid mengatur bahasa & contoh, bukan formatnya.
export const PERSONAL_JSON =
  " Sesuaikan tingkat bahasa, contoh, dan konteks soal/isi dengan profil murid di bawah (bila ada), tetapi tetap patuhi format JSON yang diminta. Rumus ditulis LaTeX ($...$).";

/** Buang pembungkus blok kode ```markdown … ``` yang kadang ditambahkan AI, lalu samakan penanda LaTeX. */
export const cleanMarkdown = (raw: string) => normalizeMath(raw.trim().replace(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i, "$1").trim());

/** Pengaturan "Atur Catatan" materi sebagai blok prompt (dibaca lewat driver agar tetap terbaca walau schema dev masih versi lama). */
export async function noteSettingsOf(materialId: string) {
  const doc = await Material.collection.findOne({ _id: new Types.ObjectId(materialId) }, { projection: { noteSettings: 1 } });
  const settings = doc?.noteSettings as Partial<NoteSettings> | undefined;
  return { settings, prompt: noteSettingsPrompt(settings) };
}

/** Tahap proses yang sedang berjalan; `updatedAt` ikut diperbarui sebagai tanda proses masih hidup (lihat STALE_MS). */
export async function setProgress(materialId: string, progress: string) {
  await Material.collection.updateOne({ _id: new Types.ObjectId(materialId) }, { $set: { progress, updatedAt: new Date() } }).catch(() => {});
}

/**
 * Proses AI berjalan di latar (`after`), jadi ikut hilang bila server dimulai ulang di tengah jalan. Materi/prediksi yang
 * masih "processing" tanpa kemajuan selama ini dianggap terhenti (sama dengan batas "macet" di /admin).
 */
export const STALE_MS = 30 * 60_000;
export { STALLED_ERROR };

/**
 * Pesan gagal proses untuk pengguna. `error` yang tersimpan adalah galat mentah (bisa memuat nama layanan/model AI),
 * jadi hanya untuk /admin dan tidak pernah ditampilkan ke pengguna.
 */
export const publicProcessError = (stored?: string | null) =>
  stored === STALLED_ERROR ? STALLED_ERROR : "AI sedang sibuk atau terjadi gangguan. Materimu masih tersimpan, jadi tinggal coba lagi.";

/** Teks materi yang muat di konteks AI: teks penuh bila pendek, jika tidak ringkasan + sampel potongan merata. */
export async function materialContext(materialId: string, maxChars = MAX_CONTEXT) {
  const m = await Material.findById(materialId).select("text summary title").lean();
  if (!m) throw new PublicError("Materi tidak ditemukan");
  if (m.text.length <= maxChars) return { title: m.title, text: m.text };
  const chunks = await Chunk.find({ materialId }).sort({ index: 1 }).lean();
  const budget = maxChars - m.summary.length;
  const per = chunks[0]?.text?.length || 1500;
  const take = Math.max(1, Math.floor(budget / per));
  const step = Math.max(1, chunks.length / take);
  const sampled: string[] = [];
  for (let i = 0; i < chunks.length && sampled.length < take; i += step) sampled.push(chunks[Math.floor(i)].text ?? "");
  return { title: m.title, text: `RINGKASAN:\n${m.summary}\n\nCUPLIKAN MATERI:\n${sampled.join("\n---\n")}` };
}

/** Ambil potongan materi paling relevan untuk pertanyaan (MongoDB text search), fallback ke awal materi. */
export async function retrieveChunks(materialId: string, query: string, limit = 6) {
  let found = await Chunk.find(
    { materialId, $text: { $search: query } },
    { score: { $meta: "textScore" } },
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(limit)
    .lean();
  if (found.length === 0) found = await Chunk.find({ materialId }).sort({ index: 1 }).limit(3).lean();
  return found.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((c) => c.text ?? "");
}

/** Cocokkan "topic" dari AI ke judul bab yang ada (abaikan huruf besar/kecil & awalan "Bab 2:"). */
export function matchTopic(topic: string | undefined, chapters: string[]) {
  const key = (t: string) => t.toLowerCase().replace(/^(bab\s+)?\d+[.):]\s*/, "").replace(/\s+/g, " ").trim();
  const k = key(topic ?? "");
  return (k && chapters.find((c) => key(c) === k)) || "";
}
