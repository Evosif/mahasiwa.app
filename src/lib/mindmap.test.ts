import { describe, expect, it } from "vitest";
import { cleanTree, outlineTree, overviewTree, treeSignature, type MindNode } from "./mindmap";

describe("cleanTree", () => {
  it("membersihkan label: buang Markdown, nomor urut, titik dua di akhir", () => {
    const t = cleanTree({ label: "**1. Pasar persaingan sempurna:**", note: "penjelasan" });
    expect(t.label).toBe("Pasar persaingan sempurna");
    expect(t.note).toBe("penjelasan");
  });

  it("label kosong menjadi 'Tanpa judul'", () => {
    expect(cleanTree({ label: "   " }).label).toBe("Tanpa judul");
  });

  it("jumlah anak dibatasi per tingkat (8/6/5/0) dan anak tanpa isi dibuang", () => {
    const many = (n: number): MindNode[] => Array.from({ length: n }, (_, i) => ({ label: `cabang ${i}` }));
    const t = cleanTree({
      label: "akar",
      children: [...many(10), { label: "", note: "kosong" }, { label: "valid", children: many(8) }],
    });
    expect(t.children).toHaveLength(8); // 10 dibatasi 8; anak kosong dibuang → 8 valid
    expect(t.children![0].children).toBeUndefined(); // ranting (depth 3) tidak boleh punya anak
    const branch = cleanTree({ label: "akar", children: [{ label: "b", children: many(10) }] });
    expect(branch.children![0].children).toHaveLength(6);
  });

  it("catatan panjang dipotong rapi", () => {
    const t = cleanTree({ label: "x", note: "kata ".repeat(100) });
    expect(t.note!.length).toBeLessThanOrEqual(261);
    expect(t.note!.endsWith("…")).toBe(true);
  });
});

describe("treeSignature", () => {
  it("stabil untuk pohon yang sama, berbeda bila berubah", () => {
    const a: MindNode = { label: "A", children: [{ label: "B" }] };
    expect(treeSignature(a)).toBe(treeSignature({ label: "A", children: [{ label: "B" }] }));
    expect(treeSignature(a)).not.toBe(treeSignature({ label: "A", children: [{ label: "C" }] }));
  });
});

describe("outlineTree", () => {
  it("subjudul ### jadi cabang, #### ranting, poin daftar jadi daun dengan penjelas", () => {
    const body = [
      "Pengantar singkat bab.",
      "",
      "### Jenis Pasar",
      "Paragraf penjelas jenis pasar.",
      "- **Pasar sempurna**: banyak penjual",
      "  - detail dalam",
      "",
      "#### Pasar Monopoli",
      "- satu penjual",
      "",
      "### Cek pemahaman",
      "- pertanyaan yang harus dibuang",
    ].join("\n");
    const t = outlineTree("Pasar", body);
    expect(t.label).toBe("Pasar");
    expect(t.children!.map((c) => c.label)).toEqual(["Jenis Pasar"]); // "Cek pemahaman" dilewati
    const jenis = t.children![0];
    expect(jenis.note).toBe("Paragraf penjelas jenis pasar.");
    expect(jenis.children!.some((c) => c.label === "Pasar Monopoli")).toBe(true);
    expect(jenis.children!.some((c) => c.label === "Pasar sempurna")).toBe(true);
    expect(t.children![0].children!.some((c) => c.label === "pertanyaan yang harus dibuang")).toBe(false);
  });
});

describe("overviewTree", () => {
  it("akar = judul materi, cabang = bab dengan nomor babnya", () => {
    const t = overviewTree("Ekonomi", "pengantar", [
      { title: "Permintaan", tree: { label: "Permintaan", note: "n", children: [{ label: "x" }] } },
      { title: "Penawaran", tree: { label: "Penawaran", note: "m" } },
    ]);
    expect(t.children).toHaveLength(2);
    expect(t.children![0]).toMatchObject({ label: "Permintaan", chapter: 0 });
    expect(t.children![1].chapter).toBe(1);
    expect(t.children![0].children).toEqual([{ label: "x" }]);
  });
});
