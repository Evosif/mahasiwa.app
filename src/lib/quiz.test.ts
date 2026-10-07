import { describe, expect, it } from "vitest";
import { blankMatches, quizTypeLabel } from "./quiz";

describe("quizTypeLabel", () => {
  it("label jenis soal, bawaan pilihan ganda", () => {
    expect(quizTypeLabel("bs")).toBe("Benar/Salah");
    expect(quizTypeLabel("isian")).toBe("Isi Titik-titik");
    expect(quizTypeLabel(null)).toBe("Pilihan Ganda");
    expect(quizTypeLabel("aneh")).toBe("Pilihan Ganda");
  });
});

describe("blankMatches", () => {
  it("cocok tanpa peduli huruf besar/kecil, aksen, dan tanda baca", () => {
    expect(blankMatches("Elastisitas", "elastisitas")).toBe(true);
    expect(blankMatches("hukum  ohm!", "Hukum Ohm")).toBe(true);
  });

  it("variasi jawaban yang diterima", () => {
    expect(blankMatches("permintaan", "Demand", ["permintaan"])).toBe(true);
    expect(blankMatches("Rp", "Rupiah", ["rp", "rupiah"])).toBe(true);
  });

  it("salah ketik satu huruf dimaafkan untuk jawaban ≥ 5 huruf", () => {
    expect(blankMatches("inflase", "inflasi")).toBe(true);
    expect(blankMatches("elastisita", "elastisitas")).toBe(true);
  });

  it("jawaban pendek tidak dimaafkan salah ketiknya", () => {
    expect(blankMatches("uo", "ui")).toBe(false);
  });

  it("jawaban kosong atau salah tetap salah", () => {
    expect(blankMatches("", "inflasi")).toBe(false);
    expect(blankMatches("   ", "inflasi")).toBe(false);
    expect(blankMatches("deflasi", "inflasi")).toBe(false);
  });
});
