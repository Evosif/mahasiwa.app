/** Pengaturan catatan per materi, dipilih di langkah "Atur Catatan" saat membuat materi baru. */

import type { Preferences } from "./onboarding";

export const NOTE_MODES = [
  { key: "kilat", label: "Kilat", desc: "Poin penting saja" },
  { key: "standar", label: "Standar", desc: "Seimbang" },
  { key: "lengkap", label: "Lengkap", desc: "Detail & mendalam" },
] as const;

export const NOTE_TONES = [
  { key: "santai", label: "Ramah & Santai" },
  { key: "formal", label: "Sopan & Formal" },
  { key: "akademis", label: "Akademis" },
] as const;

export const NOTE_LANGUAGES = [
  { key: "id", label: "Bahasa Indonesia" },
  { key: "en", label: "English" },
] as const;

type NoteMode = (typeof NOTE_MODES)[number]["key"];
export type NoteTone = (typeof NOTE_TONES)[number]["key"];
type NoteLanguage = (typeof NOTE_LANGUAGES)[number]["key"];
export type NoteSettings = { mode: NoteMode; tone: NoteTone; language: NoteLanguage };

const pick = <T extends { key: string }>(list: readonly T[], v: unknown, fallback: T["key"]): T["key"] =>
  list.some((x) => x.key === v) ? (v as T["key"]) : fallback;

export function parseNoteSettings(raw: { mode?: unknown; tone?: unknown; language?: unknown }, fallbackTone: NoteTone = "santai"): NoteSettings {
  return {
    mode: pick(NOTE_MODES, raw.mode, "standar"),
    tone: pick(NOTE_TONES, raw.tone, fallbackTone),
    language: pick(NOTE_LANGUAGES, raw.language, "id"),
  };
}

/**
 * Pilihan awal "Atur Catatan" dari profil onboarding (referensi personal):
 * mode dari waktu belajar & cara belajar, gaya dari gaya bahasa yang ia pilih.
 */
export function defaultNoteSettings(p?: Preferences | null): NoteSettings {
  const styles = p?.styles ?? [];
  const minutes = p?.dailyMinutes ?? 20;
  const short = styles.includes("ringkas") || minutes <= 10 || !!p?.struggles?.includes("waktu");
  const deep = styles.includes("mendalam") || minutes >= 60;
  return {
    mode: short && !deep ? "kilat" : deep && !short ? "lengkap" : "standar",
    tone: p?.tone === "formal" ? "formal" : "santai",
    language: "id",
  };
}

/** Rentang jumlah bab kerangka per mode. */
export const chapterRange = (mode?: string | null) =>
  `Jumlah bab sesuai kebutuhan materi (biasanya ${mode === "kilat" ? "3–8" : mode === "lengkap" ? "6–16" : "4–12"}),`;

const MODE_RULES: Record<NoteMode, string> = {
  kilat:
    "Mode KILAT (untuk mengulang cepat): padat dan langsung ke inti, tetapi SEMUA konsep penting bab tetap tercakup. Pembuka satu kalimat. Isi berupa poin, dan SETIAP poin kalimat lengkap yang menjelaskan (boleh diawali istilah tebal), bukan potongan kata. Lewati daftar \"Istilah penting\" kecuali sangat perlu. \"Cek pemahaman\" cukup 1–2 pertanyaan.",
  standar:
    "Mode STANDAR (paham konsep): ringkas — tiap konsep penting dijelaskan singkat lewat paragraf pendek plus satu contoh nyata, tanpa kalimat pengantar atau pengulangan; poin hanya untuk daftar/langkah.",
  lengkap:
    "Mode LENGKAP (mendalam): tetap padat, tanpa bertele-tele — bahas sebab-akibat dan mekanismenya secara singkat namun tuntas, beri 2 contoh untuk konsep penting, kaitkan antarbagian, dan sertakan contoh soal beserta pembahasannya bila relevan.",
};

const TONE_RULES: Record<NoteTone, string> = {
  santai:
    "Gaya penulisan santai tapi rapi, seperti kakak tingkat yang pandai menjelaskan: boleh \"kamu\", kalimat mengalir; tanpa slang berlebihan (\"banget\", \"gaes\", \"yuk\"), tanpa sapaan, tidak alay.",
  formal: "Gaya penulisan baku dan sopan, tetap sederhana dan mudah dipahami.",
  akademis: "Gaya penulisan akademis seperti buku ajar: kalimat baku dan istilah ilmiah (selalu dijelaskan artinya), tetap runtut dan mudah diikuti.",
};

const LANGUAGE_RULES: Record<NoteLanguage, string> = {
  id: "Tulis seluruh catatan dalam Bahasa Indonesia.",
  en: "Tulis SELURUH catatan dalam bahasa Inggris (judul, pengantar, isi bab, istilah dan definisinya) walaupun materi sumbernya berbahasa Indonesia. Aturan \"gunakan Bahasa Indonesia\" di atas tidak berlaku untuk catatan ini.",
};

/** Blok prompt pengaturan catatan; ditaruh setelah profil murid dan diutamakan bila berbeda. */
export function noteSettingsPrompt(s?: Partial<NoteSettings> | null) {
  if (!s) return "";
  const v = parseNoteSettings(s);
  return `\n\nPENGATURAN CATATAN MATERI INI (dipilih pengguna; utamakan di atas profil murid bila berbeda):\n- ${MODE_RULES[v.mode]}\n- ${TONE_RULES[v.tone]}\n- ${LANGUAGE_RULES[v.language]}`;
}
