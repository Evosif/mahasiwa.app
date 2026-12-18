/** Jenis ujian yang ditebak dari judul/nama file soal supaya pengguna tidak perlu memilihnya manual. */
export type ExamType = "latihan" | "kuis" | "uts" | "uas";

// Yang dicari: singkatan umum di judul/file ("UTS Ekonomi 2024.pdf") dan padanan kata panjangnya.
const RULES: [ExamType, RegExp][] = [
  ["uas", /\buas\b|ujian\s+akhir|\bfinal\b/i],
  ["uts", /\buts\b|ujian\s+tengah|\bmidterm\b/i],
  ["kuis", /\bkuis\b|\bquiz\b/i],
];

/** "Soal UAS Kalkulus 2024" → "uas"; tanpa petunjuk → "latihan". */
export function detectExamType(...texts: (string | null | undefined)[]): ExamType {
  // Garis bawah/strip/titik pada nama file dianggap pemisah kata ("UTS_Ekonomi.pdf" → "UTS Ekonomi pdf")
  const haystack = texts.filter(Boolean).join(" ").replace(/[_\-.]+/g, " ");
  for (const [type, re] of RULES) if (re.test(haystack)) return type;
  return "latihan";
}
