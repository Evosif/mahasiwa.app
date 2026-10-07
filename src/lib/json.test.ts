import { describe, expect, it } from "vitest";
import { extractJSON, fixLatexEscapes } from "./json";

describe("fixLatexEscapes", () => {
  it("menggandakan backslash perintah LaTeX yang bukan escape JSON sah", () => {
    expect(fixLatexEscapes(String.raw`{"q":"$A \cap B$"}`)).toBe(String.raw`{"q":"$A \\cap B$"}`);
    expect(fixLatexEscapes(String.raw`{"s":"\{"`)).toBe(String.raw`{"s":"\\{"`);
    expect(fixLatexEscapes(String.raw`{"s":"1\,5"}`)).toBe(String.raw`{"s":"1\\,5"}`);
  });

  it("perintah LaTeX yang huruf awalnya seperti escape JSON tetap digandakan", () => {
    expect(fixLatexEscapes(String.raw`{"s":"\neg x"}`)).toBe(String.raw`{"s":"\\neg x"}`);
    expect(fixLatexEscapes(String.raw`{"s":"\times 2"}`)).toBe(String.raw`{"s":"\\times 2"}`);
  });

  it("escape JSON sah dibiarkan", () => {
    expect(fixLatexEscapes(String.raw`{"s":"baris\nbaru"}`)).toBe(String.raw`{"s":"baris\nbaru"}`);
    expect(fixLatexEscapes(String.raw`{"s":"tab\tdi sini"}`)).toBe(String.raw`{"s":"tab\tdi sini"}`);
    expect(fixLatexEscapes('{"s":"caf\\u00e9"}')).toBe('{"s":"caf\\u00e9"}');
  });

  it("backslash yang sudah digandakan tidak disentuh lagi", () => {
    expect(fixLatexEscapes(String.raw`{"s":"$A \\cap B$"}`)).toBe(String.raw`{"s":"$A \\cap B$"}`);
  });
});

describe("extractJSON", () => {
  it("membaca JSON dalam blok kode", () => {
    expect(extractJSON('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJSON('```\n[{"b":2}]\n```')).toEqual([{ b: 2 }]);
  });

  it("membaca JSON dari teks dengan kalimat pengantar", () => {
    expect(extractJSON('Jawabannya: {"a": [1, 2, 3]} selesai.')).toEqual({ a: [1, 2, 3] });
  });

  it("memperbaiki LaTeX tanpa escape sebelum parse", () => {
    const raw = "```json\n" + String.raw`{"q":"$A \cap B$","options":["$x$","$y$"]}` + "\n```";
    expect(extractJSON(raw)).toEqual({ q: "$A \\cap B$", options: ["$x$", "$y$"] });
  });

  it("melempar galat untuk teks yang bukan JSON", () => {
    expect(() => extractJSON("maaf, saya tidak bisa")).toThrow();
  });
});
