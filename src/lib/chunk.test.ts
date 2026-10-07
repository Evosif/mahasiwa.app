import { describe, expect, it } from "vitest";
import { chunkText } from "./chunk";

const para = (n: number) => `Kalimat panjang untuk diuji. `.repeat(n).trim();

describe("chunkText", () => {
  it("teks pendek menjadi satu potongan", () => {
    expect(chunkText("Materi singkat.")).toEqual(["Materi singkat."]);
  });

  it("teks kosong tidak menghasilkan potongan", () => {
    expect(chunkText("")).toEqual([]);
    expect(chunkText("   ")).toEqual([]);
  });

  it("memotong di batas paragraf bila ada di separuh akhir jendela", () => {
    const text = `${para(40)}\n\n${para(40)}`;
    const chunks = chunkText(text, 1000, 0);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].endsWith("…") || chunks[0].endsWith(".")).toBe(true);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(1000);
  });

  it("semua bagian akhir teks tetap tercakup (overlap menutup sambungan)", () => {
    const text = Array.from({ length: 10 }, (_, i) => `Paragraf ${i}. ${para(10)}`).join("\n\n");
    const chunks = chunkText(text, 1200, 150);
    const tail = text.slice(-80);
    expect(chunks.some((c) => c.includes(tail.slice(0, 60)))).toBe(true);
  });

  it("tanpa paragraf pun tidak ada infinite loop dan isinya utuh", () => {
    const text = "a".repeat(5000);
    const chunks = chunkText(text, 1500, 150);
    expect(chunks.length).toBeGreaterThanOrEqual(4);
    expect(chunks.every((c) => c.length > 0 && c.length <= 1500)).toBe(true);
  });
});
