/** Algoritma SM-2 sederhana. grade: 0=lupa, 1=sulit, 2=bisa, 3=mudah */
export type Grade = 0 | 1 | 2 | 3;

export function schedule(card: { ease: number; interval: number; repetitions: number }, grade: Grade) {
  const q = [1, 3, 4, 5][grade]; // petakan ke skala SM-2 0..5
  let { ease, interval, repetitions } = card;
  if (q < 3) {
    repetitions = 0;
    interval = 0; // ulang hari ini
  } else {
    repetitions += 1;
    interval = repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.round(interval * ease);
    if (grade === 3) interval = Math.round(interval * 1.3) || 1;
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const dueAt = new Date(Date.now() + (interval === 0 ? 10 * 60 * 1000 : interval * 86400000));
  return { ease, interval, repetitions, dueAt };
}
