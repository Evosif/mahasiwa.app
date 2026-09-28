/** Aturan Duel 1vs1 (dipakai klien & server). */
export const DUEL_SECONDS = 20; // waktu per soal
export const DUEL_COUNTS = [5, 10] as const;
export const DUEL_EXPIRE_HOURS = 72; // tantangan yang tidak diselesaikan dalam 3 hari ditutup
/** Kelonggaran jaringan sebelum jawaban dianggap habis waktu. */
export const DUEL_GRACE_MS = 1500;

/** Poin satu soal (seperti Kahoot): benar = 500 + bonus kecepatan hingga 500; salah/habis waktu = 0. */
export function duelPoints(correct: boolean, elapsedMs: number) {
  if (!correct) return 0;
  const left = Math.max(0, 1 - elapsedMs / (DUEL_SECONDS * 1000));
  return Math.round(500 + 500 * left);
}

export const fmtPoints = (n: number) => n.toLocaleString("id-ID");
