export type AnalysisPoint = { label: string; text: string };
export type ExamAnalysis = { intro: string; points: AnalysisPoint[] };

const BULLET = /^(?:[-*•]|\d+[.)])\s+/;

/** Buang penanda tebal **…** (label sudah diambil terpisah); rumus $…$ dibiarkan utuh. */
const strip = (s: string) => s.replace(/\*\*/g, "").trim();
/** Titik dua pemisah di ujung label ikut tertangkap regex; buang supaya labelnya bersih. */
const cleanLabel = (s: string) => strip(s).replace(/[:：]$/, "").trim();

/**
 * Ubah Markdown "Pola Soal Ujian" dari AI menjadi daftar poin agar bisa dirender rapi
 * (baris berlabel, bukan paragraf Markdown besar). Mengembalikan null bila isinya bukan
 * daftar, pemanggil lalu memakai render Markdown biasa sebagai cadangan.
 * Baris di luar bullet: paragraf pembuka masuk `intro`, teks setelah bullet dilanjutkan
 * ke poin di atasnya, dan `###` menjadi label untuk bullet tanpa label sendiri.
 */
export function parseAnalysis(md: string): ExamAnalysis | null {
  const intro: string[] = [];
  const points: AnalysisPoint[] = [];
  let heading = "";
  for (const raw of (md ?? "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (BULLET.test(line)) {
      const body = line.replace(BULLET, "").trim();
      const m = body.match(/^\*\*(.+?)\*\*\s*[:\u2014–-]?\s*(.*)$/);
      points.push(m ? { label: cleanLabel(m[1]), text: strip(m[2]) } : { label: heading, text: strip(body) });
      heading = "";
    } else if (/^#{1,6}\s/.test(line)) {
      heading = strip(line.replace(/^#{1,6}\s*/, ""));
    } else if (points.length > 0) {
      points[points.length - 1].text += ` ${strip(line)}`;
    } else {
      intro.push(strip(line));
    }
  }
  return points.length >= 2 ? { intro: intro.join(" "), points } : null;
}
