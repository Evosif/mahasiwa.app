import { describe, expect, it } from "vitest";
import { parseAnalysis } from "./exam-analysis";

describe("parseAnalysis", () => {
  it("bullet berlabel tebal → label + teks", () => {
    const r = parseAnalysis("- **Bentuk soal:** 60% pilihan ganda, 40% esai.\n- **Saran fokus:** latihan bab 3–5.");
    expect(r?.points).toEqual([
      { label: "Bentuk soal", text: "60% pilihan ganda, 40% esai." },
      { label: "Saran fokus", text: "latihan bab 3–5." },
    ]);
  });

  it("paragraf pembuka masuk intro; rumus $…$ dan angka bullet utuh", () => {
    const r = parseAnalysis("**Topik:** rata-rata $\\bar{x}$ dan median.\n- Topik A muncul 3 kali\n2. Topik B muncul 1 kali");
    expect(r?.intro).toBe("Topik: rata-rata $\\bar{x}$ dan median.");
    expect(r?.points).toEqual([
      { label: "", text: "Topik A muncul 3 kali" },
      { label: "", text: "Topik B muncul 1 kali" },
    ]);
  });

  it("### menjadi label bullet tanpa label sendiri (bullet pertama saja)", () => {
    const r = parseAnalysis("### Pola soal\n- Statistik deskriptif\n- **Bentuk:** esai");
    expect(r?.points[0]).toEqual({ label: "Pola soal", text: "Statistik deskriptif" });
    expect(r?.points[1]).toEqual({ label: "Bentuk", text: "esai" });
  });

  it("baris lanjutan setelah bullet menyambung ke poin di atasnya", () => {
    const r = parseAnalysis("- Poin pertama\nbaris lanjutan.\n- Poin kedua");
    expect(r?.points[0].text).toBe("Poin pertama baris lanjutan.");
  });

  it("bullet tanpa teks setelah label → teks kosong, bukan undefined", () => {
    const r = parseAnalysis("- **Fokus belajar**\n- **Bentuk:** esai");
    expect(r?.points[0]).toEqual({ label: "Fokus belajar", text: "" });
  });

  it("bukan daftar (kurang dari 2 bullet) → null agar dirender Markdown", () => {
    expect(parseAnalysis("Hanya satu kalimat paragraf.")).toBeNull();
    expect(parseAnalysis("- Hanya satu bullet")).toBeNull();
    expect(parseAnalysis("")).toBeNull();
  });
});
