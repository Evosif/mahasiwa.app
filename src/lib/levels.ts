import { BookOpen, GraduationCap, Lightbulb, Sprout, Trophy, type LucideIcon } from "lucide-react";

/**
 * Tangga level (2026-09-29; dulu hanya 6 gelar sehingga Level 2–3 sama-sama "Pelajar Rajin"): tiap level sampai
 * Level 20 punya gelar sendiri, dikelompokkan per tahap. Setelah Level 20 levelnya tetap naik dengan gelar terakhir.
 * XP untuk mencapai level n = 50·(n−1)².
 */
export const TIERS: { key: string; name: string; tone: "info" | "success" | "primary" | "sun" | "accent"; icon: LucideIcon; titles: string[] }[] = [
  { key: "mulai", name: "Mulai", tone: "info", icon: Sprout, titles: ["Mahasiswa Baru", "Penjelajah Materi", "Pembaca Tekun", "Pelajar Rajin"] },
  { key: "rutin", name: "Rutin", tone: "success", icon: BookOpen, titles: ["Pelajar Konsisten", "Pencatat Andal", "Pemburu Paham", "Penjelas Ulung"] },
  { key: "paham", name: "Paham", tone: "primary", icon: Lightbulb, titles: ["Pejuang Ilmu", "Penakluk Ujian", "Asisten Dosen", "Cendekia"] },
  { key: "unggul", name: "Unggul", tone: "sun", icon: GraduationCap, titles: ["Sarjana", "Peneliti Muda", "Magister", "Doktor"] },
  { key: "puncak", name: "Puncak", tone: "accent", icon: Trophy, titles: ["Pakar", "Profesor", "Maestro", "Legenda Kampus"] },
];

const xpForLevel = (level: number) => 50 * (level - 1) ** 2;

/** Semua level bergelar, urut dari Level 1. */
export const LEVEL_LADDER = TIERS.flatMap((tier, t) =>
  tier.titles.map((title, i) => {
    const level = TIERS.slice(0, t).reduce((n, x) => n + x.titles.length, 0) + i + 1;
    return { level, title, tier, xp: xpForLevel(level) };
  }),
);

export const MAX_TITLED_LEVEL = LEVEL_LADDER.length;

const rung = (level: number) => LEVEL_LADDER[Math.min(level, MAX_TITLED_LEVEL) - 1];

export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(xp, 0) / 50)) + 1;
  const curr = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const { title, tier } = rung(level);
  return {
    level, title, tier, nextTitle: rung(level + 1).title,
    progress: (xp - curr) / (next - curr), current: xp - curr, needed: next - curr, next,
  };
}
