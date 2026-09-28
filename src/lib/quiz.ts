/** Jenis soal kuis (dipakai klien & server). */
export const QUIZ_TYPES = [
  { key: "pg", label: "Pilihan Ganda", desc: "Pilih satu jawaban dari 4 opsi" },
  { key: "bs", label: "Benar/Salah", desc: "Tentukan pernyataan benar atau salah" },
  { key: "isian", label: "Isi Titik-titik", desc: "Lengkapi kalimat dengan kata yang tepat" },
] as const;
export type QuizType = (typeof QUIZ_TYPES)[number]["key"];
export const quizTypeLabel = (t?: string | null) => QUIZ_TYPES.find((x) => x.key === t)?.label ?? "Pilihan Ganda";

/** Huruf kecil, tanpa tanda aksen/baca, spasi dirapikan. */
function norm(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Jarak edit sederhana (untuk memaafkan salah ketik kecil). */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Jawaban isian dianggap benar bila sama (tanpa beda huruf/tanda baca) dengan kunci atau variasinya; salah ketik 1 huruf dimaafkan untuk jawaban ≥ 5 huruf. */
export function blankMatches(given: string, answer: string, accepted: string[] = []) {
  const g = norm(given);
  if (!g) return false;
  return [answer, ...accepted].some((k) => {
    const n = norm(k);
    return !!n && (n === g || (n.length >= 5 && distance(n, g) <= 1));
  });
}
