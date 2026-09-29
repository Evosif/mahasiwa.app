/**
 * Pengulangan berjarak: SM-2 yang disesuaikan seperti Anki (dipakai server & klien).
 * grade: 0 = Lupa (ulang ±10 menit lagi), 1 = Sulit, 2 = Bisa, 3 = Mudah.
 * - Kartu baru / baru saja lupa: Sulit & Bisa → besok, Mudah → 4 hari.
 * - Setelahnya: Sulit ×1,2, Bisa ×ease, Mudah ×ease×1,3; selalu naik minimal 1 hari dan Mudah selalu lebih lama dari Bisa.
 * - Ease (seberapa cepat jarak membesar): Lupa −0,2, Sulit −0,15, Mudah +0,15 (batas 1,3–3,5).
 */
export type Grade = 0 | 1 | 2 | 3;
export type SrsState = { ease?: number | null; interval?: number | null; repetitions?: number | null };

const MAX_DAYS = 365;
const RELEARN_MS = 10 * 60 * 1000;

/** Jarak (hari) sampai kartu muncul lagi bila dijawab dengan `grade`; 0 = hari ini (±10 menit). */
export function nextInterval(card: SrsState, grade: Grade) {
  if (grade === 0) return 0;
  const ease = card.ease || 2.5;
  const interval = Math.max(0, card.interval ?? 0);
  if (!card.repetitions) return grade === 3 ? 4 : 1;
  const hard = Math.max(interval + 1, interval * 1.2);
  const good = Math.max(interval + 1, interval * ease);
  const easy = Math.max(interval + 2, interval * ease * 1.3, Math.round(good) + 1);
  return Math.min(MAX_DAYS, Math.round(grade === 1 ? hard : grade === 2 ? good : easy));
}

export function schedule(card: SrsState, grade: Grade) {
  const interval = nextInterval(card, grade);
  const change = grade === 0 ? -0.2 : grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0;
  const ease = Math.min(3.5, Math.max(1.3, (card.ease || 2.5) + change));
  const repetitions = grade === 0 ? 0 : (card.repetitions ?? 0) + 1;
  const dueAt = new Date(Date.now() + (interval === 0 ? RELEARN_MS : interval * 86_400_000));
  return { ease, interval, repetitions, dueAt };
}

/** Label singkat jarak untuk tombol nilai ("10 mnt", "besok", "4 hari", "2 mgg", "3 bln"). */
export function intervalLabel(days: number) {
  if (days <= 0) return "10 mnt";
  if (days === 1) return "besok";
  if (days < 7) return `${days} hari`;
  if (days < 30) return `${Math.round(days / 7)} mgg`;
  if (days < 365) return `${Math.round(days / 30)} bln`;
  return "1 thn";
}
