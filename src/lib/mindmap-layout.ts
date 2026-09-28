import type { MindNode } from "./mindmap";

/**
 * Tata letak mind map (sisi klien): pohon mendatar, akar di kiri (atau di tengah dengan cabang di kiri & kanan),
 * tiap cabang utama berwarna sendiri.
 * Ukuran simpul dihitung dari lebar teks sebenarnya (canvas measureText, font halaman) supaya SVG
 * dan gambar PNG hasil unduhan persis sama.
 */

export type Tone = "primary" | "info" | "success" | "sun";
/** Warna cabang utama bergiliran (token di globals.css; teksnya ≥4,5:1 di atas warna -soft). */
export const BRANCH_TONES: Tone[] = ["info", "success", "sun", "primary"];

export type Spec = { size: number; weight: number; lh: number; padX: number; padY: number; max: number; radius: number; lines: number };
/** Gaya per tingkat: akar, cabang utama, ranting, daun. */
const SPECS: Spec[] = [
  { size: 15, weight: 700, lh: 20, padX: 18, padY: 12, max: 240, radius: 18, lines: 4 },
  { size: 13.5, weight: 600, lh: 18.5, padX: 14, padY: 9, max: 210, radius: 15, lines: 3 },
  { size: 13, weight: 500, lh: 17.5, padX: 12, padY: 7.5, max: 200, radius: 12, lines: 3 },
  { size: 12.5, weight: 500, lh: 17, padX: 11, padY: 6.5, max: 190, radius: 11, lines: 3 },
];
/** Layar sempit (HP): huruf lebih besar tapi kotak lebih ramping, supaya tetap terbaca walau peta diperkecil. */
const COMPACT_SPECS: Spec[] = [
  { size: 16, weight: 700, lh: 21, padX: 14, padY: 11, max: 180, radius: 16, lines: 5 },
  { size: 15, weight: 600, lh: 20, padX: 12, padY: 9, max: 170, radius: 14, lines: 4 },
  { size: 14.5, weight: 500, lh: 19.5, padX: 11, padY: 8, max: 165, radius: 12, lines: 4 },
  { size: 14, weight: 500, lh: 19, padX: 10, padY: 7, max: 160, radius: 11, lines: 4 },
];
const specOf = (depth: number, compact: boolean) => {
  const list = compact ? COMPACT_SPECS : SPECS;
  return list[Math.min(depth, list.length - 1)];
};
export const fontOf = (s: Spec, family: string) => `${s.weight} ${s.size}px ${family}`;
/** Tebal alas "3D" di bawah simpul (seperti tombol & kartu aplikasi). */
export const baseOffset = (depth: number) => (depth === 0 ? 4 : depth === 1 ? 3 : depth === 2 ? 2 : 0);
/** Tebal & kepekatan garis ke simpul di tingkat `depth`. */
export const edgeStyle = (depth: number) =>
  depth <= 1 ? { width: 2.75, opacity: 0.9 } : depth === 2 ? { width: 2, opacity: 0.65 } : { width: 1.6, opacity: 0.5 };

export type Box = {
  /** Jalur indeks dari akar: "0", "0.2", "0.2.1" (tetap sama selama pohonnya sama). */
  id: string;
  parent: string | null;
  node: MindNode;
  depth: number;
  tone: Tone;
  /** Arah tumbuh cabang: 1 = ke kanan akar, -1 = ke kiri akar. */
  side: Side;
  /** Gaya teks & kotak simpul ini. */
  s: Spec;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: string[];
  /** Jumlah anak langsung. */
  kids: number;
  /** Jumlah keturunan yang disembunyikan karena cabangnya diciutkan (0 = terbuka). */
  hidden: number;
};

export type Side = 1 | -1;

export type Measure = (text: string, font: string) => number;

/** Pengukur lebar teks memakai canvas (dengan cache). */
export function canvasMeasure(): Measure {
  const ctx = document.createElement("canvas").getContext("2d");
  const cache = new Map<string, number>();
  return (text, font) => {
    const key = font + "|" + text;
    let w = cache.get(key);
    if (w === undefined) {
      if (ctx) ctx.font = font;
      w = ctx ? ctx.measureText(text).width : text.length * 7;
      cache.set(key, w);
    }
    return w;
  };
}

/** Bungkus label ke beberapa baris selebar `max`; kata yang terlalu panjang dipecah, sisa baris diganti "…". */
function wrap(text: string, max: number, maxLines: number, font: string, measure: Measure) {
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (measure(next, font) <= max) {
      cur = next;
      continue;
    }
    if (cur) lines.push(cur);
    let rest = word;
    while (rest.length > 2 && measure(rest, font) > max) {
      let i = rest.length - 1;
      while (i > 1 && measure(rest.slice(0, i) + "-", font) > max) i--;
      lines.push(rest.slice(0, i) + "-");
      rest = rest.slice(i);
    }
    cur = rest;
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && measure(last + "…", font) > max) last = last.slice(0, -1).trimEnd();
  kept[maxLines - 1] = last + "…";
  return kept;
}

export function countDescendants(n: MindNode): number {
  return (n.children ?? []).reduce((a, c) => a + 1 + countDescendants(c), 0);
}

const GAP_X = [64, 46, 40];
const COMPACT_GAP_X = [44, 36, 32];

/**
 * Susun simpul yang terlihat. Akar di (0, tengah = 0); anak di kanan induknya, ditumpuk & dipusatkan vertikal.
 * `compact` untuk layar sempit (lihat COMPACT_SPECS). `bilateral` = cabang utama dibagi ke kanan & kiri akar
 * (tinggi peta kira-kira separuhnya, cocok untuk bingkai lebar).
 */
export function layoutTree(
  root: MindNode,
  collapsed: Set<string>,
  family: string,
  measure: Measure,
  { compact = false, bilateral = false }: { compact?: boolean; bilateral?: boolean } = {},
): Box[] {
  const gaps = compact ? COMPACT_GAP_X : GAP_X;
  const gapX = (depth: number) => gaps[Math.min(depth, gaps.length - 1)];
  type Tmp = { box: Box; kids: Tmp[]; H: number; block: number };
  const gapY = (a: Tmp, b: Tmp) => (a.kids.length || b.kids.length ? 20 : a.box.depth <= 1 ? 14 : 10);
  const blockOf = (kids: Tmp[]) => kids.reduce((a, k, i) => a + k.H + (i ? gapY(kids[i - 1], k) : 0), 0);

  const build = (node: MindNode, id: string, parent: string | null, depth: number, tone: Tone): Tmp => {
    const s = specOf(depth, compact);
    const font = fontOf(s, family);
    const lines = wrap(node.label, s.max - s.padX * 2, s.lines, font, measure);
    const textW = Math.max(...lines.map((l) => measure(l, font)), 0);
    const w = Math.ceil(Math.max(textW + s.padX * 2, depth === 0 ? 120 : 64));
    const h = Math.ceil(lines.length * s.lh + s.padY * 2);
    const children = node.children ?? [];
    const open = !collapsed.has(id);
    const kids = open
      ? children.map((c, i) => build(c, `${id}.${i}`, id, depth + 1, depth === 0 ? BRANCH_TONES[i % BRANCH_TONES.length] : tone))
      : [];
    const block = blockOf(kids);
    return {
      box: { id, parent, node, depth, tone, side: 1, s, x: 0, y: 0, w, h, lines, kids: children.length, hidden: open ? 0 : countDescendants(node) },
      kids,
      block,
      H: Math.max(h, block),
    };
  };

  const out: Box[] = [];
  /** Tumpuk `kids` mulai dari `y`; `x` = tepi simpul yang menghadap induknya (kiri bila side 1, kanan bila -1). */
  const stack = (kids: Tmp[], x: number, y: number, side: Side) => {
    kids.forEach((k, i) => {
      if (i) y += gapY(kids[i - 1], k);
      place(k, x, y, side);
      y += k.H;
    });
  };
  const place = (t: Tmp, x: number, top: number, side: Side) => {
    const b = t.box;
    b.side = side;
    b.x = side > 0 ? x : x - b.w;
    b.y = top + (t.H - b.h) / 2;
    out.push(b);
    const gap = gapX(b.depth);
    stack(t.kids, side > 0 ? b.x + b.w + gap : b.x - gap, top + (t.H - t.block) / 2, side);
  };
  const tree = build(root, "0", null, 0, "primary");
  if (!bilateral || tree.kids.length < 2) {
    place(tree, 0, -tree.H / 2, 1);
    return out;
  }
  // Bagi cabang utama (urutannya tetap): awal di kanan, sisanya di kiri, dengan tinggi kedua sisi seimbang.
  const n = tree.kids.length;
  let split = 1;
  let best = Infinity;
  for (let i = 1; i < n; i++) {
    const tall = Math.max(blockOf(tree.kids.slice(0, i)), blockOf(tree.kids.slice(i)));
    if (tall <= best) [best, split] = [tall, i];
  }
  const right = tree.kids.slice(0, split);
  const left = tree.kids.slice(split);
  const b = tree.box;
  b.x = 0;
  b.y = -b.h / 2;
  out.push(b);
  const gap = gapX(0);
  stack(right, b.w + gap, -blockOf(right) / 2, 1);
  stack(left, -gap, -blockOf(left) / 2, -1);
  return out;
}

export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

export function boundsOf(boxes: Box[]): Bounds {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const n of boxes) {
    const toggle = n.kids && n.depth ? 12 : 0; // tombol ciutkan di tepi luar simpul
    b.minX = Math.min(b.minX, n.x - (n.side < 0 ? toggle : 0));
    b.minY = Math.min(b.minY, n.y);
    b.maxX = Math.max(b.maxX, n.x + n.w + (n.side > 0 ? toggle : 0));
    b.maxY = Math.max(b.maxY, n.y + n.h + baseOffset(n.depth));
  }
  return b;
}

type Pt = { x: number; y: number };
type Rect = Pt & { w: number; h: number };
export type Offset = Pt;

/** Geser simpul sesuai susunan pengguna; geseran induk ikut memindahkan seluruh cabangnya. */
export function applyOffsets(boxes: Box[], offsets: Record<string, Offset>): Box[] {
  if (!Object.keys(offsets).length) return boxes;
  const acc = new Map<string, Offset>();
  // `boxes` berurutan induk dulu baru anak-anaknya (lihat place() di layoutTree)
  return boxes.map((b) => {
    const own = offsets[b.id];
    const up = b.parent ? acc.get(b.parent) : undefined;
    const d = { x: (up?.x ?? 0) + (own?.x ?? 0), y: (up?.y ?? 0) + (own?.y ?? 0) };
    acc.set(b.id, d);
    return d.x || d.y ? { ...b, x: b.x + d.x, y: b.y + d.y } : b;
  });
}

/** Garis lengkung dari tepi induk ke tepi anak (kanan → kiri; terbalik bila anak dipindah ke kiri induknya). */
export function edgePath(p: Rect, c: Rect) {
  const left = c.x + c.w / 2 < p.x + p.w / 2;
  const sx = left ? p.x : p.x + p.w;
  const sy = p.y + p.h / 2;
  const ex = left ? c.x + c.w : c.x;
  const ey = c.y + c.h / 2;
  const mx = sx + (ex - sx) * 0.5;
  return `M${sx.toFixed(1)} ${sy.toFixed(1)}C${mx.toFixed(1)} ${sy.toFixed(1)} ${mx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

/** Warna simpul (nama token CSS) untuk gambar PNG; di layar diatur lewat class .mm-* di globals.css dengan aturan yang sama. */
function look(b: Box) {
  if (b.depth === 0) return { fill: "primary-solid", stroke: "", strokeW: 0, text: "on-primary", base: "primary-ink" };
  if (b.depth === 1) return { fill: `${b.tone}-soft`, stroke: b.tone, strokeW: 2, text: b.tone, base: b.tone };
  return { fill: "card", stroke: "line", strokeW: 1.5, text: "ink", base: "line" };
}

/** Gambar peta yang sedang terlihat ke PNG (2×, dibatasi supaya aman di HP) dengan warna tema aktif. */
export function renderPng(boxes: Box[], opts: { family: string; colorsFrom: Element; footer: string }): Promise<Blob | null> {
  const cs = getComputedStyle(opts.colorsFrom);
  const color = (name: string) => cs.getPropertyValue(`--${name}`).trim() || "#888888";
  const b = boundsOf(boxes);
  const pad = 48;
  const footerH = 30;
  const W = b.maxX - b.minX + pad * 2;
  const H = b.maxY - b.minY + pad * 2 + footerH;
  const scale = Math.min(2, 8000 / W, 8000 / H, Math.sqrt(16_000_000 / (W * H)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.scale(scale, scale);
  ctx.fillStyle = color("paper");
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(pad - b.minX, pad - b.minY);

  const byId = new Map(boxes.map((n) => [n.id, n]));
  ctx.lineCap = "round";
  for (const c of boxes) {
    const p = c.parent ? byId.get(c.parent) : null;
    if (!p) continue;
    const e = edgeStyle(c.depth);
    ctx.globalAlpha = e.opacity;
    ctx.lineWidth = e.width;
    ctx.strokeStyle = color(c.tone);
    ctx.stroke(new Path2D(edgePath(p, c)));
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const n of boxes) {
    const s = n.s;
    const l = look(n);
    const off = baseOffset(n.depth);
    if (off) {
      ctx.beginPath();
      ctx.roundRect(n.x, n.y + off, n.w, n.h, s.radius);
      ctx.fillStyle = color(l.base);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.roundRect(n.x, n.y, n.w, n.h, s.radius);
    ctx.fillStyle = color(l.fill);
    ctx.fill();
    if (l.stroke) {
      ctx.lineWidth = l.strokeW;
      ctx.strokeStyle = color(l.stroke);
      ctx.stroke();
    }
    ctx.fillStyle = color(l.text);
    ctx.font = fontOf(s, opts.family);
    n.lines.forEach((line, i) => ctx.fillText(line, n.x + n.w / 2, n.y + s.padY + s.lh * (i + 0.5)));
    if (n.hidden) {
      const tx = n.side > 0 ? n.x + n.w : n.x;
      ctx.beginPath();
      ctx.arc(tx, n.y + n.h / 2, n.hidden > 9 ? 11 : 9.5, 0, Math.PI * 2);
      ctx.fillStyle = color("card");
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = color(n.tone);
      ctx.stroke();
      ctx.fillStyle = color(n.tone);
      ctx.font = `700 10px ${opts.family}`;
      ctx.fillText(String(n.hidden), tx, n.y + n.h / 2 + 0.5);
    }
  }
  ctx.restore();

  ctx.font = `600 12px ${opts.family}`;
  ctx.fillStyle = color("muted");
  ctx.textAlign = "right";
  ctx.fillText(opts.footer, W - 20, H - 20);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
