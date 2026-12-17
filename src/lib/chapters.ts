export type Chapter = { title: string; body: string };

/** Hapus format Markdown sederhana supaya bisa ditampilkan sebagai teks biasa. */
export function plainText(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Bab baru dihitung "selesai dibaca" bila isinya minimal sekian kata: bab kosong/pendek (mis. baru ditambah lewat
 * "Ubah") tidak ikut progres, tidak dicentang, dan tidak memberi XP.
 */
export const MIN_READ_WORDS = 50;
export const wordCount = (md: string) => {
  const text = plainText(md);
  return text ? text.split(" ").length : 0;
};
export const isReadable = (c: Chapter) => wordCount(c.body) >= MIN_READ_WORDS;

/** Paragraf biasa pertama (bukan daftar/tabel/kode/heading) sebagai teks biasa, dipotong ±`max` karakter. */
export function leadText(md: string, max = 320) {
  const block = md
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|[-*+]\s|\d+[.)]\s|\||>|```|~~~)/.test(b));
  const text = block ? plainText(block) : "";
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max) > max * 0.6 ? text.lastIndexOf(" ", max) : max).replace(/[,.;:]$/, "") + "…";
}

/** Cuplikan pendek ringkasan untuk kartu materi (tanpa heading & format Markdown). */
export function summarySnippet(md: string) {
  return md
    .replace(/^#+\s.*$/gm, "")
    .replace(/[*_`>#|-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
}

/** Panjang (karakter) deskripsi materi yang dianggap sudah singkat; lihat `shortenOverview` di study/notes.ts. */
export const BRIEF_MAX = 180;

/** Pengantar sudah satu kalimat pendek (tidak perlu diringkas AI). Kosong = belum. */
export function isBrief(intro: string) {
  const text = plainText(intro);
  return text.length > 0 && text.length <= BRIEF_MAX + 40;
}

/** Deskripsi singkat untuk ditampilkan: kalimat pertama dari paragraf pembuka, dipotong bila masih panjang. */
export function briefText(md: string) {
  const text = leadText(md, 600);
  const first = /^.+?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  return first.length <= BRIEF_MAX + 40 ? first : leadText(first, BRIEF_MAX);
}

/** Judul bab seperti yang dibaca `splitChapters` (tanpa Markdown & nomor "Bab 1."). */
export function chapterTitle(raw: string) {
  return plainText(raw).replace(/^(bab\s+)?\d+[.):]\s*/i, "");
}

/**
 * Pecah ringkasan AI menjadi bab: tiap heading `##` = satu bab, teks sebelum heading pertama = pengantar.
 * Heading di dalam blok kode diabaikan. Ringkasan tanpa `##` dijadikan satu bab.
 */
export function splitChapters(summary: string): { intro: string; chapters: Chapter[] } {
  const intro: string[] = [];
  const chapters: { title: string; lines: string[] }[] = [];
  let fenced = false;

  for (const line of summary.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const h2 = !fenced && /^##\s+(.+)$/.exec(line);
    if (h2) {
      chapters.push({ title: chapterTitle(h2[1]) || `Bab ${chapters.length + 1}`, lines: [] });
    } else if (chapters.length) {
      chapters[chapters.length - 1].lines.push(line);
    } else if (!/^#\s/.test(line)) {
      intro.push(line); // judul `#` di awal ringkasan sudah tampil sebagai judul halaman
    }
  }

  const introText = intro.join("\n").trim();
  if (!chapters.length) return { intro: "", chapters: introText ? [{ title: "Ringkasan", body: introText }] : [] };
  return { intro: introText, chapters: chapters.map((c) => ({ title: c.title, body: c.lines.join("\n").trim() })) };
}

/** Kalimat di teks biasa yang memuat `key` (huruf kecil), dipotong bila terlalu panjang. `null` bila tidak ada/terlalu pendek. */
export function sentenceAround(text: string, key: string, min = 25) {
  const at = text.toLowerCase().indexOf(key);
  if (at < 0) return null;
  const before = Math.max(text.lastIndexOf(". ", at), text.lastIndexOf("? ", at), text.lastIndexOf("! ", at), text.lastIndexOf(": ", at));
  const start = before < 0 ? 0 : before + 2;
  const stop = text.slice(at).search(/[.!?](\s|$)/);
  const end = stop < 0 ? text.length : at + stop + 1;
  let s = text.slice(start, end).trim();
  if (s.length > 260) {
    const from = Math.max(0, at - start - 90);
    s = (from > 0 ? "…" : "") + s.slice(from, from + 230).trim() + "…";
  }
  return s.length >= min ? s : null;
}

/** Kebalikan `splitChapters`: susun lagi pengantar + bab menjadi satu ringkasan Markdown. */
export function joinChapters(intro: string, chapters: Chapter[]) {
  return [intro.trim(), ...chapters.map((c) => `## ${c.title}\n\n${c.body.trim()}`)].filter(Boolean).join("\n\n");
}

/** Heading `#`/`##` di dalam isi bab diturunkan jadi `###`, karena `##` adalah pemisah bab. */
export function demoteHeadings(md: string) {
  let fenced = false;
  return md
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      return fenced ? line : line.replace(/^#{1,2}(\s)/, "###$1");
    })
    .join("\n");
}

// Rumus: $$…$$ atau $…$ (bukan bagian dari $$)
const MATH_SPLIT = /(\$\$[\s\S]+?\$\$|(?<![$\\])\$(?!\$)[^$\n]+?\$(?!\$))/;
// "Rumus" yang sebenarnya kode: tag HTML/XML (<head>, <!DOCTYPE html>) atau atribut bernilai kutip (target="_blank")
const CODE_LIKE = /<\/?[!a-zA-Z][^<>]*>|[\w-]\s*=\s*["'“”‘’]/;

/**
 * AI kadang membungkus kode dengan LaTeX ("$<head>$", "$target="_self"$") sehingga tampil miring & berantakan: ubah jadi
 * `kode`. Backslash-spasi gaya LaTeX di teks biasa juga dibuang ("VS\ Code" → "VS Code"). Rumus sungguhan tidak diubah.
 */
export function fixCodeMath(text: string) {
  if (!text.includes("$") && !text.includes("\\ ")) return text;
  return text
    .split(MATH_SPLIT)
    .map((part, i) => {
      if (i % 2 === 0) return part.replace(/(?<=[A-Za-z0-9])\\ (?=[A-Za-z0-9])/g, " ");
      if (part.startsWith("$$")) return part;
      const inner = part.slice(1, -1);
      if (!CODE_LIKE.test(inner)) return part;
      const code = inner.replace(/\\([ _{}#%&$])/g, "$1").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();
      return "`" + code + "`";
    })
    .join("");
}

/**
 * Samakan penanda rumus: `\[ … \]` → `$$ … $$` dan `\( … \)` → `$ … $` (sebagian jawaban AI memakai gaya ini), lalu
 * kode yang terlanjur ditulis sebagai rumus dijadikan `kode` (fixCodeMath).
 * Isi kode program (blok ``` dan `kode pendek`) tidak diubah, mis. regex "\(\d+\)".
 */
export function normalizeMath(md: string) {
  return md
    .split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/)
    .map((part, i) =>
      i % 2
        ? part
        : fixCodeMath(part.replace(/\\\[([\s\S]+?)\\\]/g, (_, x: string) => `$$${x.trim()}$$`).replace(/\\\(([\s\S]+?)\\\)/g, (_, x: string) => `$${x.trim()}$`)),
    )
    .join("");
}
