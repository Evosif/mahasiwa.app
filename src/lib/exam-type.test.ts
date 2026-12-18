import { describe, expect, it } from "vitest";
import { detectExamType } from "./exam-type";

describe("detectExamType", () => {
  it("mengenali singkatan dan kata panjang", () => {
    expect(detectExamType("Soal UAS Kalkulus 2024")).toBe("uas");
    expect(detectExamType("UTS_Ekonomi_2023.pdf")).toBe("uts");
    expect(detectExamType("Ujian Akhir Semester Genap")).toBe("uas");
    expect(detectExamType("Kuis Statistik 2")).toBe("kuis");
    expect(detectExamType("Midterm Fisika")).toBe("uts");
  });

  it("menganggap latihan bila tidak ada petunjuk", () => {
    expect(detectExamType("Soal tahun lalu", "dokumen.pdf")).toBe("latihan");
    expect(detectExamType(null, undefined, "")).toBe("latihan");
  });

  it("mengenali di nama file walau judul kosong", () => {
    expect(detectExamType("", "UAS_Manajemen.pdf")).toBe("uas");
  });
});
