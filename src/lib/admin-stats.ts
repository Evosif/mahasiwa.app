import "server-only";
import { Event } from "@/models/Event";
import { Activity } from "@/models/Activity";
import { addDays, todayWIB } from "./date";

/** Rentang waktu dasbor admin (hari). */
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const parseRange = (value?: string): Range => {
  const n = Number(value);
  return (RANGES as readonly number[]).includes(n) ? (n as Range) : 30;
};

export const diffDays = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
/** n hari terakhir termasuk hari ini, dari yang terlama. */
export const lastDays = (n: number) => Array.from({ length: n }, (_, i) => todayWIB(n - 1 - i));
/** Senin (WIB) dari minggu tanggal ini. */
export const weekOf = (day: string) => addDays(day, -((new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7));

export const pct = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
/** Perubahan persen dibanding periode sebelumnya; undefined bila periode sebelumnya kosong. */
export const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : undefined);

export const shortDate = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

/** "hari ini", "kemarin", "5 hari lalu", atau tanggal bila sudah lama. */
export function ago(day?: string | null) {
  if (!day) return "–";
  const d = diffDays(day, todayWIB());
  if (d <= 0) return "hari ini";
  if (d === 1) return "kemarin";
  if (d < 30) return `${d} hari lalu`;
  return shortDate(day);
}

/**
 * Hari aktif = kunjungan tercatat (Event "kunjungan") ∪ hari mendapat XP (Activity; data sebelum kunjungan dicatat).
 * Dikembalikan per pengguna dan per hari.
 */
export async function activeDays(filter: { since?: string; userIds?: unknown[]; exclude?: unknown[] }) {
  const visits: Record<string, unknown> = { name: "kunjungan" };
  const xp: Record<string, unknown> = { xp: { $gt: 0 } };
  if (filter.since) {
    visits.day = { $gte: filter.since };
    xp.date = { $gte: filter.since };
  }
  if (filter.userIds) {
    visits.userId = { $in: filter.userIds };
    xp.userId = { $in: filter.userIds };
  } else if (filter.exclude?.length) {
    // Akun admin/uji tidak ikut dihitung (lihat internalIds di src/lib/admin.ts)
    visits.userId = { $nin: filter.exclude };
    xp.userId = { $nin: filter.exclude };
  }
  const [v, a] = await Promise.all([
    Event.find(visits).select("userId day -_id").lean<{ userId: unknown; day: string }[]>(),
    Activity.find(xp).select("userId date -_id").lean<{ userId: unknown; date: string }[]>(),
  ]);
  const byUser = new Map<string, Set<string>>();
  const byDay = new Map<string, Set<string>>();
  const add = (userId: unknown, day: string) => {
    const u = String(userId);
    if (!byUser.has(u)) byUser.set(u, new Set());
    byUser.get(u)!.add(day);
    if (!byDay.has(day)) byDay.set(day, new Set());
    byDay.get(day)!.add(u);
  };
  for (const e of v) add(e.userId, e.day);
  for (const e of a) add(e.userId, e.date);
  return { byUser, byDay };
}

/** Jumlah pengguna unik yang aktif pada hari-hari [from, to]. */
export function uniqueActive(byDay: Map<string, Set<string>>, from: string, to = todayWIB()) {
  const users = new Set<string>();
  for (const [day, set] of byDay) if (day >= from && day <= to) for (const u of set) users.add(u);
  return users.size;
}

/** Nama kejadian (track) yang mudah dibaca, sebagai kalimat aktivitas ("… menyelesaikan kuis"). */
const EVENT_LABEL: Record<string, string> = {
  kunjungan: "Membuka aplikasi",
  "bab-selesai": "Menyelesaikan bab",
  "kuis-selesai": "Menyelesaikan kuis",
  "buat-kuis": "Membuat kuis",
  "ulang-kartu": "Mengulang flashcard",
  "jawab-soal": "Menjawab soal ujian",
  // "Jelaskan dengan kata-katamu" sudah dihapus (2026-10-12); label tetap supaya kejadian lama terbaca
  jelaskan: "Menjelaskan dengan kata sendiri (lama)",
  mindmap: "Membuat mind map",
  "pahami-istilah": "Memahami istilah",
  chat: "Bertanya ke Chat AI",
  "ringkasan-kilat": "Membuka Ringkasan Kilat",
  "ubah-seleksi": "Mengubah bagian dengan AI",
  "revisi-bab": "Merevisi bab dengan AI",
  unggah: "Mengunggah materi",
  lapor: "Melaporkan kesalahan",
  // Simulasi Ujian sudah dihapus (2026-09-29); label tetap supaya kejadian lama terbaca
  "buat-simulasi": "Menyusun simulasi ujian (lama)",
  "simulasi-mulai": "Mulai simulasi ujian (lama)",
  "simulasi-selesai": "Menyelesaikan simulasi ujian (lama)",
  "kartu-dari-simulasi": "Soal simulasi jadi flashcard (lama)",
  // Duel/Tantangan sudah dihapus (2026-09-28); label tetap supaya kejadian lama terbaca
  "buat-duel": "Membuat duel (lama)",
  "terima-duel": "Ikut duel (lama)",
  "duel-ulang": "Tanding ulang (lama)",
  "duel-selesai": "Menyelesaikan duel (lama)",
  "ranked-selesai": "Menyelesaikan ronde ranked (lama)",
  "ranked-rekaman": "Ranked melawan rekaman (lama)",
  "ranked-bot": "Ranked melawan bot (lama)",
  "buat-soal": "Membuat soal ujian",
  "kartu-dari-kuis": "Menjadikan soal salah flashcard",
};
const PAGE_LABEL: Record<string, string> = {
  bab: "Bab", kuis: "Kuis", flashcard: "Flashcards", prediksi: "Soal Ujian", mindmap: "Mind Map", istilah: "Istilah",
  chat: "Chat", ringkasan: "Ringkasan Kilat", dokumen: "Dokumen", cari: "Cari", simulasi: "Simulasi Ujian (lama)", duel: "Duel (lama)",
};
export const eventLabel = (name: string) =>
  EVENT_LABEL[name] ?? (name.startsWith("buka:") ? `Membuka ${PAGE_LABEL[name.slice(5)] ?? name.slice(5)}` : name);

/** Kelompok kejadian untuk filter umpan aktivitas. */
export const EVENT_GROUPS = {
  belajar: { label: "Belajar", names: ["bab-selesai", "kuis-selesai", "ulang-kartu", "jawab-soal", "pahami-istilah", "unggah"] },
  ai: { label: "Pakai AI", names: ["chat", "buat-kuis", "mindmap", "ringkasan-kilat", "ubah-seleksi", "revisi-bab", "buat-soal"] },
  buka: { label: "Membuka halaman", names: [] as string[] },
  kunjungan: { label: "Kunjungan", names: ["kunjungan"] },
} as const;
export type EventGroup = keyof typeof EVENT_GROUPS;

/** Kejadian yang memanggil AI (perkiraan beban/biaya AI per fitur). */
export const AI_EVENTS: [string, string][] = [
  ["unggah", "Memproses materi baru"],
  ["chat", "Chat AI"],
  ["buat-kuis", "Membuat kuis"],
  ["jawab-soal", "Menilai jawaban soal ujian"],
  ["mindmap", "Membuat mind map bab"],
  ["pahami-istilah", "Pahami istilah lebih dalam"],
  ["ringkasan-kilat", "Ringkasan Kilat"],
  ["ubah-seleksi", "Ubah bagian dengan AI"],
  ["revisi-bab", "Revisi bab dengan AI"],
  ["buat-soal", "Membuat soal ujian"],
];

/** Fitur yang token AI-nya dicatat langsung dari respons penyedia (model AiUsage, lihat recordUsage di ai.ts).
 *  Dipakai halaman /admin/konten untuk memantau biaya per fitur; chat (stream) berupa taksiran dari panjang teks. */
export const AI_FEATURES: [string, string][] = [
  ...AI_EVENTS,
  ["buat-flashcard", "Membuat flashcard"],
  ["kunci-soal", "Contoh jawaban prediksi"],
  ["prediksi-ujian", "Prediksi dari soal ujian lama"],
  ["perbaiki-deskripsi", "Memperbaiki deskripsi materi"],
  ["lainnya", "Lainnya"],
];

/** Deret per hari (untuk grafik tren) dari peta tanggal → nilai. */
export const series = (days: string[], map: Map<string, number>) => days.map((d) => map.get(d) ?? 0);

/** Hitung kemunculan tiap tanggal. */
export function countByDay(dates: string[]) {
  const map = new Map<string, number>();
  for (const d of dates) map.set(d, (map.get(d) ?? 0) + 1);
  return map;
}

/** Waktu n menit yang lalu (mis. batas "sedang online" / materi macet). */
export const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);
