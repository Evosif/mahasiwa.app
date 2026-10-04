/**
 * Bagian aplikasi dari alamat halaman, untuk pencatatan waktu (Visit). ID materi/kuis dibuang supaya datanya
 * bersih & bisa dijumlahkan per bagian. Alamat di luar daftar = "lainnya".
 */
const MATERIAL_PARTS = ["mindmap", "istilah", "tutor", "flashcard", "kuis", "prediksi", "ringkasan", "dokumen", "cetak"];
const TOP = ["dashboard", "ujian", "mata-kuliah", "streak", "level", "leaderboard", "profil", "cari", "flashcard", "materi"];

export function sectionOf(path: string) {
  const parts = path.split("?")[0].split("/").filter(Boolean);
  if (parts[0] === "materi" && parts[1]) {
    if (parts[2] === "bab") return "bab";
    if (parts[2] && MATERIAL_PARTS.includes(parts[2])) return parts[2] === "cetak" ? "dokumen" : parts[2] === "tutor" ? "chat" : parts[2];
    return "materi";
  }
  if (parts[0] === "materi") return "daftar-materi";
  if (parts[0] === "kuis") return "kuis";
  return parts[0] && TOP.includes(parts[0]) ? parts[0] : "lainnya";
}

const SECTION_LABEL: Record<string, string> = {
  dashboard: "Dashboard",
  "daftar-materi": "Daftar materi",
  materi: "Halaman materi",
  bab: "Membaca bab",
  mindmap: "Mind Map",
  istilah: "Istilah",
  chat: "Chat AI",
  flashcard: "Flashcards",
  kuis: "Kuis",
  prediksi: "Soal Ujian",
  ringkasan: "Ringkasan Kilat",
  dokumen: "Dokumen",
  ujian: "Ujian",
  simulasi: "Simulasi Ujian (lama)",
  "mata-kuliah": "Mata Kuliah",
  streak: "Streak",
  level: "Level",
  leaderboard: "Leaderboard",
  profil: "Profil",
  cari: "Cari",
  lainnya: "Lainnya",
};
export const sectionLabel = (key: string) => SECTION_LABEL[key] ?? key;

export const DEVICES = ["hp", "tablet", "desktop"] as const;
export const DEVICE_LABEL: Record<string, string> = { hp: "HP", tablet: "Tablet", desktop: "Laptop/PC" };

/** Detik → "12 mnt" / "1 j 5 mnt" / "40 dtk". */
export function duration(sec: number) {
  const s = Math.round(sec);
  if (s < 60) return `${s} dtk`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} mnt`;
  return `${Math.floor(m / 60)} j${m % 60 ? ` ${m % 60} mnt` : ""}`;
}

/** Sesi "langsung keluar" = waktu aktif kurang dari ini (detik). */
export const BOUNCE_SEC = 30;
