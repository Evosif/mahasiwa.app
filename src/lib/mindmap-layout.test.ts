import { describe, expect, it } from "vitest";
import { applyOffsets, baseOffset, boundsOf, countDescendants, edgePath, edgeStyle, layoutTree, type Box } from "./mindmap-layout";

// pengukur lebar teks palsu: 7px per karakter (tanpa canvas)
const measure = (text: string) => text.length * 7;

describe("gaya per tingkat", () => {
  it("alas & garis mengecil makin dalam", () => {
    expect(baseOffset(0)).toBe(4);
    expect(baseOffset(1)).toBe(3);
    expect(baseOffset(2)).toBe(2);
    expect(baseOffset(5)).toBe(0);
    expect(edgeStyle(0).width).toBeGreaterThan(edgeStyle(3).width);
  });
});

describe("countDescendants", () => {
  it("menghitung semua keturunan", () => {
    expect(countDescendants({ label: "a" })).toBe(0);
    expect(countDescendants({ label: "a", children: [{ label: "b" }, { label: "c", children: [{ label: "d" }] }] })).toBe(3);
  });
});

describe("layoutTree", () => {
  const root = {
    label: "Akar",
    children: [
      { label: "Cabang 1", children: [{ label: "Daun 1" }, { label: "Daun 2" }] },
      { label: "Cabang 2" },
    ],
  };

  it("semua simpul terpasang, induk dulu, id jalur indeks", () => {
    const boxes = layoutTree(root, new Set(), "Poppins", measure);
    expect(boxes.map((b) => b.id)).toEqual(["0", "0.0", "0.0.0", "0.0.1", "0.1"]);
    expect(boxes[0].parent).toBeNull();
    expect(boxes[1].parent).toBe("0");
  });

  it("anak berada di kanan induknya (akar di kiri)", () => {
    const boxes = layoutTree(root, new Set(), "Poppins", measure);
    const byId = new Map(boxes.map((b) => [b.id, b]));
    expect(byId.get("0.0")!.x).toBeGreaterThan(byId.get("0")!.x);
    expect(byId.get("0.0.0")!.x).toBeGreaterThan(byId.get("0.0")!.x);
  });

  it("cabang diciutkan: anak tidak digambar, jumlahnya dicatat", () => {
    const boxes = layoutTree(root, new Set(["0.0"]), "Poppins", measure);
    const ids = boxes.map((b) => b.id);
    expect(ids).not.toContain("0.0.0");
    const collapsed = boxes.find((b) => b.id === "0.0")!;
    expect(collapsed.hidden).toBe(2);
  });

  it("peta bilateral membagi cabang ke dua sisi", () => {
    const wide = { label: "Akar", children: [{ label: "B1" }, { label: "B2" }, { label: "B3" }, { label: "B4" }] };
    const boxes = layoutTree(wide, new Set(), "Poppins", measure, { bilateral: true });
    const sides = new Set(boxes.filter((b) => b.depth === 1).map((b) => b.side));
    expect(sides.has(1)).toBe(true);
    expect(sides.has(-1)).toBe(true);
  });
});

describe("boundsOf", () => {
  it("mencakup semua kotak", () => {
    const boxes: Box[] = [
      { id: "0", parent: null, node: { label: "a" }, depth: 0, tone: "primary", side: 1, s: {} as never, x: 0, y: 0, w: 100, h: 40, lines: [], kids: 0, hidden: 0 },
      { id: "1", parent: "0", node: { label: "b" }, depth: 1, tone: "info", side: 1, s: {} as never, x: 200, y: 60, w: 50, h: 30, lines: [], kids: 2, hidden: 0 },
    ];
    const b = boundsOf(boxes);
    expect(b.minX).toBe(0);
    expect(b.minY).toBe(0);
    expect(b.maxX).toBeGreaterThanOrEqual(250);
    expect(b.maxY).toBeGreaterThanOrEqual(90);
  });
});

describe("applyOffsets", () => {
  const boxes: Box[] = [
    { id: "0", parent: null, node: { label: "a" }, depth: 0, tone: "primary", side: 1, s: {} as never, x: 0, y: 0, w: 10, h: 10, lines: [], kids: 1, hidden: 0 },
    { id: "0.0", parent: "0", node: { label: "b" }, depth: 1, tone: "info", side: 1, s: {} as never, x: 50, y: 0, w: 10, h: 10, lines: [], kids: 0, hidden: 0 },
  ];

  it("tanpa pergeseran → daftar sama", () => {
    expect(applyOffsets(boxes, {})).toBe(boxes);
  });

  it("geseran induk membawa seluruh cabangnya", () => {
    const out = applyOffsets(boxes, { "0": { x: 10, y: 5 } });
    expect(out[0].x).toBe(10);
    expect(out[1].x).toBe(60); // 50 + geseran induk
    expect(out[1].y).toBe(5);
  });
});

describe("edgePath", () => {
  it("garis dari tepi induk ke tepi anak", () => {
    const p = { x: 0, y: 0, w: 100, h: 40 };
    const c = { x: 200, y: 60, w: 80, h: 30 };
    const d = edgePath(p, c);
    expect(d.startsWith("M100.0 20.0")).toBe(true);
    expect(d).toContain("C");
    expect(d.endsWith("200.0 75.0")).toBe(true);
  });
});
