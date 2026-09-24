/** Skor 0–100 untuk tulisan; data lama (hanya band IELTS 0–9) dikonversi kira-kira. */
export function essayScore(f?: { score?: number | null; band?: number | null } | null) {
  if (!f) return null;
  if (typeof f.score === "number") return Math.round(f.score);
  if (typeof f.band === "number") return Math.round((f.band / 9) * 100);
  return null;
}
