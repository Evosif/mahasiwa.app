import { describe, expect, it } from "vitest";
import { toMaterialCard, toPredictionCard } from "./cards";

const base = { _id: "507f1f77bcf86cd799439011", title: "Judul", status: "ready", createdAt: new Date("2026-10-01T00:00:00Z") };

describe("toMaterialCard", () => {
  it("sumber YouTube", () => {
    expect(toMaterialCard({ ...base, fileName: null, mimeType: null, youtube: { videoId: "abc" } }).type).toBe("YouTube");
  });

  it("teks tempelan (tanpa file)", () => {
    expect(toMaterialCard({ ...base, fileName: null, mimeType: null }).type).toBe("Teks");
  });

  it("foto (mime image)", () => {
    expect(toMaterialCard({ ...base, fileName: "catatan.jpg", mimeType: "image/jpeg" }).type).toBe("Foto");
  });

  it("dokumen (pdf/dll)", () => {
    expect(toMaterialCard({ ...base, fileName: "modul.pdf", mimeType: "application/pdf" }).type).toBe("Dokumen");
  });

  it("jumlah bab & cuplikan dari ringkasan", () => {
    const m = toMaterialCard({ ...base, fileName: "x.pdf", mimeType: "application/pdf", summary: "Pengantar.\n\n## Bab A\n\nIsi.\n\n## Bab B\n\nIsi." });
    expect(m.chapters).toBe(2);
    expect(m.snippet).toBe("Pengantar. Isi. Isi.");
  });

  it("materi gagal tidak punya cuplikan", () => {
    expect(toMaterialCard({ ...base, fileName: "x.pdf", mimeType: "application/pdf", summary: "" }).snippet).toBe("");
  });
});

describe("toPredictionCard", () => {
  it("jumlah soal, file, dan topik unik (maks 4)", () => {
    const p = toPredictionCard({
      ...base,
      subject: "Ekonomi",
      sources: [{}, {}],
      items: [{ topic: "Inflasi" }, { topic: "Inflasi" }, { topic: "Permintaan" }, { topic: "Penawaran" }, { topic: "PDB" }, { topic: "" }],
    });
    expect(p.questions).toBe(6);
    expect(p.files).toBe(2);
    expect(p.topics).toEqual(["Inflasi", "Permintaan", "Penawaran", "PDB"]);
  });
  it("membedakan jenis berkas untuk lencana kartu", () => {
    const f = (fileName: string | null, mimeType: string | null, videoId?: string) =>
      toMaterialCard({ ...base, fileName, mimeType, ...(videoId ? { youtube: { videoId } } : {}) }).format;
    expect(f("modul.PDF", "application/pdf")).toBe("pdf");
    expect(f("tugas.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe("word");
    expect(f("slide.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation")).toBe("ppt");
    expect(f("catatan.jpg", "image/jpeg")).toBe("foto");
    expect(f(null, null, "abc")).toBe("youtube");
    expect(f(null, null)).toBe("teks");
    expect(f("ringkas.md", "text/markdown")).toBe("teks");
  });
});
