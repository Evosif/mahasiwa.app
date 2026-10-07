import { describe, expect, it } from "vitest";
import { cleanProgram, dailyXpGoal, HAS_SEMESTER, preferencesPrompt } from "./onboarding";

describe("cleanProgram", () => {
  it("merapikan teks bebas prodi", () => {
    expect(cleanProgram("  Teknik   Informatika ")).toBe("Teknik Informatika");
    expect(cleanProgram(123)).toBe("");
  });

  it("membuang karakter yang tidak boleh masuk prompt", () => {
    expect(cleanProgram('S1<"tipis">`x`')).toBe("S1 tipis x");
    expect(cleanProgram("Baris\nbaru")).toBe("Baris baru");
  });

  it("dibatasi 60 huruf", () => {
    expect(cleanProgram("P".repeat(100))).toHaveLength(60);
  });
});

describe("dailyXpGoal", () => {
  it("target XP harian dari menit belajar; di luar daftar → 40", () => {
    expect(dailyXpGoal(10)).toBe(20);
    expect(dailyXpGoal(60)).toBe(100);
    expect(dailyXpGoal(45)).toBe(40);
    expect(dailyXpGoal(null)).toBe(40);
  });
});

describe("preferencesPrompt", () => {
  it("tanpa preferensi → kosong", () => {
    expect(preferencesPrompt("Budi", null)).toBe("");
    expect(preferencesPrompt("Budi", undefined)).toBe("");
  });

  const p = preferencesPrompt("Budi", {
    level: "s1",
    semester: "awal",
    program: "Ekonomi Pembangunan",
    field: "ekonomi",
    goals: ["ujian"],
    dailyMinutes: 30,
    studyTime: "malam",
    styles: ["ringkas"],
    tone: "formal",
    examTypes: ["esai"],
    struggles: ["lupa"],
    interests: ["olahraga"],
  });

  it("profil berisi data murid", () => {
    expect(p).toContain("Nama panggilan: Budi.");
    expect(p).toContain("Ekonomi Pembangunan");
    expect(p).toContain("Lulus UTS / UAS dengan nilai bagus");
    expect(p).toContain("sekitar 30 menit");
    expect(p).toContain("sopan & formal");
  });

  it("aturan penyesuaian konkret per jawaban", () => {
    expect(p).toContain("dunia bisnis, UMKM, pasar, keuangan pribadi"); // contoh dari bidangnya
    expect(p).toContain("Sering keluar di ujian"); // goal ujian
    expect(p).toContain("esai: latih menjawab runtut"); // bentuk ujian kampusnya
    expect(p).toContain("cepat lupa"); // hambatan belajar
    expect(p).toContain("olahraga"); // minat di luar kuliah
    expect(p).toContain("sopan dan formal");
  });

  it("nama hanya boleh disebut di percakapan, bukan di catatan", () => {
    expect(p).toContain("Hanya dalam percakapan (chat/tutor)");
    expect(p).toContain("JANGAN menyapa atau menyebut namanya");
  });

  it("semester hanya untuk jenjang kuliah", () => {
    expect(preferencesPrompt("Budi", { level: "s1", semester: "akhir" })).toContain("tingkat akhir");
    expect(preferencesPrompt("Budi", { level: "sma", semester: "akhir" })).not.toContain("tingkat akhir");
  });

  it("contoh minat tidak boleh dipaksakan ke soal ujian", () => {
    expect(p).toContain("jangan di soal ujian");
  });
});

describe("HAS_SEMESTER", () => {
  it("hanya jenjang kuliah ditanya semester", () => {
    expect(HAS_SEMESTER).toEqual(["d3", "s1", "s2"]);
  });
});
