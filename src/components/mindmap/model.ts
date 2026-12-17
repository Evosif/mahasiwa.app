import type { MindNode } from "@/lib/mindmap";
import { boundsOf, type Box, type Offset } from "@/lib/mindmap-layout";

export type View = { x: number; y: number; k: number };
export type Size = { w: number; h: number };
export type Pt = { x: number; y: number };
export type Gesture =
  /** Baru menekan: belum tahu mau geser peta, pindah simpul, atau sekadar ketuk. */
  | { kind: "press"; start: Pt; v: View; hit: Element | null; node: string | null; pointerId: number; touch: boolean }
  | { kind: "pan"; start: Pt; v: View }
  | { kind: "drag"; id: string; start: Pt; base: Offset; moved: boolean; hit: Element | null }
  | { kind: "pinch"; d: number; mid: Pt; v: View; last: View };

export const MIN_K = 0.2;
export const MAX_K = 2.5;
export const BAR = 60; // ruang toolbar di bawah peta
export const HOLD_MS = 350; // layar sentuh: tahan simpul selama ini untuk mulai memindahkannya

export const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
/** Zoom terkecil yang masih nyaman dibaca (HP memakai simpul "compact" berhuruf lebih besar). */
export const readableK = (narrow: boolean) => (narrow ? 0.72 : 0.6);

/** Tinggi bingkai peta (juga dipakai tampilan "sedang dibuat"); tidak melebihi layar HP yang dimiringkan. */
export const MAP_HEIGHT = "h-[62dvh] min-h-[min(360px,80dvh)] sm:h-[min(70dvh,720px)] sm:min-h-[min(460px,80dvh)]";

/** Ciutkan tingkat terdalam sampai jumlah ujung cabang yang tampil muat di layar (HP lebih sedikit). */
export function initialCollapsed(tree: MindNode, narrow: boolean) {
  const set = new Set<string>();
  const deepest = (n: MindNode): number => (n.children?.length ? 1 + Math.max(...n.children.map(deepest)) : 0);
  const tips = (n: MindNode, id: string): number =>
    set.has(id) || !n.children?.length ? 1 : n.children.reduce((a, c, i) => a + tips(c, `${id}.${i}`), 0);
  const collapseAt = (n: MindNode, id: string, d: number, target: number) => {
    if (d === target) {
      if (n.children?.length) set.add(id);
    } else n.children?.forEach((c, i) => collapseAt(c, `${id}.${i}`, d + 1, target));
  };
  for (let depth = deepest(tree); depth > 1 && tips(tree, "0") > (narrow ? 8 : 30); depth--) collapseAt(tree, "0", 0, depth - 1);
  return set;
}

/**
 * Seluruh peta pas di layar; bila jadi terlalu kecil untuk dibaca, zoom ditahan di ukuran terbaca dan
 * akar ditaruh di kiri (peta dua sisi: di tengah) sehingga sisanya tinggal digeser.
 */
export function fitView(boxes: Box[], size: Size): View {
  const b = boundsOf(boxes);
  const root = boxes[0];
  const narrow = size.w < 640;
  const pad = narrow ? 16 : 32;
  const W = size.w - pad * 2;
  const H = size.h - pad - BAR;
  const bw = b.maxX - b.minX;
  const bh = b.maxY - b.minY;
  const k = Math.max(Math.min(W / bw, H / bh, 1.1), readableK(narrow));
  const x =
    bw * k <= W
      ? pad + (W - bw * k) / 2 - b.minX * k
      : boxes.some((n) => n.side < 0)
        ? pad + W / 2 - (root.x + root.w / 2) * k
        : pad - b.minX * k;
  const y = bh * k <= H ? pad + (H - bh * k) / 2 - b.minY * k : pad + H / 2 - (root.y + root.h / 2) * k;
  return { k, x, y };
}

export function reducedMotion() {
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Susunan simpul yang dipindah pengguna, disimpan per perangkat. */
export function loadOffsets(key?: string): Record<string, Offset> {
  if (!key || typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}
