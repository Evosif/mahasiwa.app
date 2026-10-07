import { describe, expect, it } from "vitest";
import {
  chapterTitle,
  demoteHeadings,
  fixCodeMath,
  isReadable,
  joinChapters,
  leadText,
  normalizeMath,
  plainText,
  sentenceAround,
  splitChapters,
  wordCount,
} from "./chapters";

describe("splitChapters", () => {
  it("memecah tiap heading ## jadi bab dan teks sebelumnya jadi pengantar", () => {
    const { intro, chapters } = splitChapters("Materi tentang ekonomi.\n\n## Hukum Permintaan\n\nIsi bab 1.\n\n## Hukum Penawaran\n\nIsi bab 2.");
    expect(intro).toBe("Materi tentang ekonomi.");
    expect(chapters.map((c) => c.title)).toEqual(["Hukum Permintaan", "Hukum Penawaran"]);
    expect(chapters[0].body).toBe("Isi bab 1.");
    expect(chapters[1].body).toBe("Isi bab 2.");
  });

  it("membuang nomor 'Bab 1.' di depan judul", () => {
    const { chapters } = splitChapters("## Bab 1. Pendahuluan\n\nIsi.\n\n## 2) Rumus\n\nIsi.");
    expect(chapters.map((c) => c.title)).toEqual(["Pendahuluan", "Rumus"]);
  });

  it("heading ## di dalam blok kode bukan pemisah bab", () => {
    const { chapters } = splitChapters("## Awal\n\nTeks.\n\n```\n## ini bukan bab\n```\n\nMasih bab awal.");
    expect(chapters).toHaveLength(1);
    expect(chapters[0].body).toContain("## ini bukan bab");
    expect(chapters[0].body).toContain("Masih bab awal.");
  });

  it("ringkasan tanpa ## menjadi satu bab 'Ringkasan'", () => {
    const { intro, chapters } = splitChapters("Paragraf pertama.\n\nParagraf kedua.");
    expect(intro).toBe("");
    expect(chapters).toEqual([{ title: "Ringkasan", body: "Paragraf pertama.\n\nParagraf kedua." }]);
  });
});

describe("joinChapters (bolak-balik splitChapters)", () => {
  it("menghasilkan kembali struktur yang sama setelah dipecah lagi", () => {
    const intro = "Pengantar singkat.";
    const chapters = [
      { title: "Bab A", body: "Isi A" },
      { title: "Bab B", body: "Isi B" },
    ];
    const again = splitChapters(joinChapters(intro, chapters));
    expect(again.intro).toBe(intro);
    expect(again.chapters).toEqual(chapters);
  });
});

describe("demoteHeadings", () => {
  it("menurunkan # dan ## jadi ###, isi blok kode tidak disentuh", () => {
    const md = "## Judul\n\n# Besar\n\n```\n## dalam kode\n```\n\n### Sudah tiga";
    expect(demoteHeadings(md)).toBe("### Judul\n\n### Besar\n\n```\n## dalam kode\n```\n\n### Sudah tiga");
  });
});

describe("plainText & leadText", () => {
  it("plainText membuang format Markdown", () => {
    expect(plainText("**Tebal** dan `kode` serta [tautan](https://x.id)")).toBe("Tebal dan kode serta tautan");
  });

  it("leadText mengambil paragraf biasa pertama, bukan daftar/heading/tabel", () => {
    const md = "# Judul\n\n- poin\n\nKalimat pembuka yang bagus.\n\nParagraf berikutnya.";
    expect(leadText(md)).toBe("Kalimat pembuka yang bagus.");
  });

  it("leadText memotong teks panjang dengan elipsis di batas kata", () => {
    const text = "kata ".repeat(100).trim();
    const out = leadText(text, 40);
    expect(out.length).toBeLessThanOrEqual(41);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("wordCount & isReadable", () => {
  it("bab pendek di bawah MIN_READ_WORDS tidak dihitung selesai dibaca", () => {
    expect(isReadable({ title: "A", body: "hanya lima kata di sini" })).toBe(false);
    expect(isReadable({ title: "A", body: "kata ".repeat(60) })).toBe(true);
    expect(wordCount("satu dua tiga")).toBe(3);
  });
});

describe("chapterTitle", () => {
  it("membuang format dan penomoran awal", () => {
    expect(chapterTitle("**Bab 2: Elastisitas**")).toBe("Elastisitas");
    expect(chapterTitle("12. Uang")).toBe("Uang");
  });
});

describe("sentenceAround", () => {
  it("mengembalikan kalimat yang memuat kata kunci", () => {
    const text = "Harga naik. Permintaan berkurang saat harga naik. Efek substitusi terjadi.";
    expect(sentenceAround(text, "permintaan")).toBe("Permintaan berkurang saat harga naik.");
  });

  it("null bila kata kunci tidak ada atau kalimatnya terlalu pendek", () => {
    expect(sentenceAround("tidak ada kata itu", "inflasi")).toBeNull();
    expect(sentenceAround("pendek saja", "pendek", 25)).toBeNull();
  });
});

describe("normalizeMath & fixCodeMath", () => {
  it("menyamakan penanda rumus \\[ \\] dan \\( \\)", () => {
    expect(normalizeMath(String.raw`Rumusnya \[E = mc^2\] dan \(a+b\).`)).toBe(String.raw`Rumusnya $$E = mc^2$$ dan $a+b$.`);
  });

  it("tidak mengubah isi kode program", () => {
    const code = "regex `\\(\\d+\\)` dan blok:\n```\n\\[x\\]\n```";
    expect(normalizeMath(code)).toBe(code);
  });

  it("'rumus' yang sebenarnya kode diubah jadi backtick", () => {
    expect(fixCodeMath("$<head>$")).toBe("`<head>`");
    expect(fixCodeMath('$target="_blank"$')).toBe('`target="_blank"`');
  });

  it("rumus sungguhan tidak diubah", () => {
    expect(fixCodeMath("$A \\cap B$")).toBe("$A \\cap B$");
    expect(fixCodeMath("Himpunan $$\\{1, 2, 3\\}$$")).toBe("Himpunan $$\\{1, 2, 3\\}$$");
  });

  it("backslash-spasi gaya LaTeX di teks biasa dibuang", () => {
    expect(fixCodeMath("Buka VS\\ Code dulu")).toBe("Buka VS Code dulu");
  });
});
