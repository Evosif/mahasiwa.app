"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { FoldHorizontal, ImageDown, Loader2, LocateFixed, Maximize, Minimize, Minus, Plus, Undo2, UnfoldHorizontal, X } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import type { MindNode } from "@/lib/mindmap";
import {
  applyOffsets, baseOffset, boundsOf, canvasMeasure, edgePath, edgeStyle, layoutTree, renderPng, type Box, type Offset,
} from "@/lib/mindmap-layout";
import { cn } from "@/lib/utils";

type View = { x: number; y: number; k: number };
type Size = { w: number; h: number };
type Pt = { x: number; y: number };
type Gesture =
  /** Baru menekan: belum tahu mau geser peta, pindah simpul, atau sekadar ketuk. */
  | { kind: "press"; start: Pt; v: View; hit: Element | null; node: string | null; pointerId: number; touch: boolean }
  | { kind: "pan"; start: Pt; v: View }
  | { kind: "drag"; id: string; start: Pt; base: Offset; moved: boolean; hit: Element | null }
  | { kind: "pinch"; d: number; mid: Pt; v: View; last: View };

const MIN_K = 0.2;
const MAX_K = 2.5;
const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));
const BAR = 60; // ruang toolbar di bawah peta
const HOLD_MS = 350; // layar sentuh: tahan simpul selama ini untuk mulai memindahkannya
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
/** Zoom terkecil yang masih nyaman dibaca (HP memakai simpul "compact" berhuruf lebih besar). */
const readableK = (narrow: boolean) => (narrow ? 0.72 : 0.6);

/** Layar sentuh (jari) — tombol di peta diberi area ketuk lebih besar. */
function useCoarsePointer() {
  return useSyncExternalStore(
    (onChange) => {
      const m = matchMedia("(pointer: coarse)");
      m.addEventListener("change", onChange);
      return () => m.removeEventListener("change", onChange);
    },
    () => matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

/** Tinggi bingkai peta (juga dipakai tampilan "sedang dibuat"); tidak melebihi layar HP yang dimiringkan. */
export const MAP_HEIGHT = "h-[62dvh] min-h-[min(360px,80dvh)] sm:h-[min(70dvh,720px)] sm:min-h-[min(460px,80dvh)]";

/** Ciutkan tingkat terdalam sampai jumlah ujung cabang yang tampil muat di layar (HP lebih sedikit). */
function initialCollapsed(tree: MindNode, narrow: boolean) {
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
function fitView(boxes: Box[], size: Size): View {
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

function reducedMotion() {
  return document.documentElement.dataset.motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Susunan simpul yang dipindah pengguna, disimpan per perangkat. */
function loadOffsets(key?: string): Record<string, Offset> {
  if (!key || typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

/**
 * Mind map interaktif (di HP: ketuk cabang = buka + dipusatkan): seret simpul untuk menyusun sendiri (HP: tahan lalu geser; seluruh cabangnya ikut),
 * geser peta (seret latar), zoom (gulir, cubit, tombol, slider), ciutkan/buka cabang, klik simpul untuk penjelasan
 * + sorot jalurnya, navigasi keyboard (panah), layar penuh, dan unduh PNG.
 * `storageKey` = kunci penyimpanan susunan simpul di perangkat. `actions` = tombol tambahan di kartu penjelasan.
 */
export function MindMapView({
  tree,
  name,
  actions,
  storageKey,
  className,
}: {
  tree: MindNode;
  /** Nama peta untuk pembaca layar & nama berkas unduhan. */
  name: string;
  actions?: (node: MindNode, path: MindNode[]) => React.ReactNode;
  storageKey?: string;
  /** Tinggi bingkai (bawaan MAP_HEIGHT). */
  className?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [family, setFamily] = useState<string | null>(null);
  const [collapsedState, setCollapsed] = useState<Set<string> | null>(null);
  const [offsets, setOffsets] = useState(() => loadOffsets(storageKey));
  const [viewState, setView] = useState<View | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focusId, setFocusId] = useState("0");
  const [dragging, setDragging] = useState<string | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [full, setFull] = useState(false);
  const [intro, setIntro] = useState(true);
  const [hint, setHint] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    // Ukur teks setelah font halaman (Poppins) siap, supaya lebar simpul pas dengan teksnya.
    const fam = getComputedStyle(el).fontFamily;
    let alive = true;
    Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 13px ${fam}`)))
      .catch(() => {})
      .finally(() => alive && setFamily(fam));
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, []);

  const narrow = size ? size.w < 640 : false;
  // Bingkai lebar (desktop, tablet mendatar): cabang utama dibagi ke kiri & kanan akar supaya peta tidak kecil
  const bilateral = !!size && !narrow && size.w > size.h * 1.15;
  // Susunan simpul disimpan terpisah per jenis tata letak (posisi geseran tidak cocok antar-keduanya).
  // Tata letak berganti (mis. jendela diubah ukurannya) = muat susunannya & paskan ulang peta.
  const offsetsKey = storageKey && bilateral ? `${storageKey}:dua-sisi` : storageKey;
  const [shape, setShape] = useState({ key: offsetsKey, bilateral });
  if (shape.key !== offsetsKey || shape.bilateral !== bilateral) {
    setShape({ key: offsetsKey, bilateral });
    setOffsets(loadOffsets(offsetsKey));
    setView(null);
  }
  const coarse = useCoarsePointer();
  const measure = useMemo(() => (family ? canvasMeasure() : null), [family]);
  const collapsed = useMemo(() => collapsedState ?? initialCollapsed(tree, narrow), [collapsedState, tree, narrow]);
  const auto = useMemo(
    () => (family && measure ? layoutTree(tree, collapsed, family, measure, { compact: narrow, bilateral }) : []),
    [tree, collapsed, family, measure, narrow, bilateral],
  );
  const boxes = useMemo(() => applyOffsets(auto, offsets), [auto, offsets]);
  const byId = useMemo(() => new Map(boxes.map((b) => [b.id, b])), [boxes]);
  const fit = useMemo(() => (size && boxes.length ? fitView(boxes, size) : null), [boxes, size]);
  // Selama pengguna belum menggeser/zoom, peta selalu pas di layar (ikut berubah saat layar diputar/diubah ukurannya).
  const view = viewState ?? fit;
  const ready = !!view && boxes.length > 0;
  const arranged = Object.keys(offsets).length > 0;

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setIntro(false), 1400);
    const h = setTimeout(() => setHint(false), 9000);
    return () => {
      clearTimeout(t);
      clearTimeout(h);
    };
  }, [ready]);

  // Simpan susunan setelah simpul dilepas (bukan tiap gerakan)
  useEffect(() => {
    if (!offsetsKey || dragging) return;
    try {
      if (Object.keys(offsets).length) localStorage.setItem(offsetsKey, JSON.stringify(offsets));
      else localStorage.removeItem(offsetsKey);
    } catch {
      // penyimpanan penuh/diblokir: susunan hanya berlaku selama halaman terbuka
    }
  }, [offsets, dragging, offsetsKey]);

  // Animasi saat cabang dibuka/diciutkan atau susunan dikembalikan: simpul bergeser dari posisi lamanya,
  // simpul baru muncul dari induknya. Saat simpul sedang diseret, posisinya langsung mengikuti jari/mouse.
  const live = useRef(new Map<string, Pt>());
  const interrupted = useRef(false); // animasi sebelumnya terhenti di tengah jalan
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const prev = live.current;
    const target = new Map(boxes.map((b) => [b.id, { x: b.x, y: b.y }]));
    live.current = target;
    if (!svg) return;
    const nodes = new Map(boxes.map((b) => [b.id, svg.querySelector<SVGGElement>(`[data-id="${b.id}"]`)]));
    const edges = new Map(boxes.map((b) => [b.id, svg.querySelector<SVGPathElement>(`[data-edge="${b.id}"]`)]));
    /** Tulis posisi simpul & garis langsung ke DOM (React hanya menulis atribut yang nilainya berubah). */
    const paint = (pos: Map<string, Pt>, fade?: number) => {
      for (const b of boxes) {
        const p = pos.get(b.id)!;
        const el = nodes.get(b.id);
        el?.setAttribute("transform", `translate(${p.x} ${p.y})`);
        if (el && !prev.has(b.id)) el.style.opacity = fade === undefined ? "" : String(fade);
      }
      for (const b of boxes) {
        const par = b.parent ? byId.get(b.parent) : null;
        if (par) edges.get(b.id)?.setAttribute("d", edgePath({ ...par, ...pos.get(par.id)! }, { ...b, ...pos.get(b.id)! }));
      }
    };
    const from = new Map<string, Pt>();
    let changed = false;
    for (const b of boxes) {
      const p = prev.get(b.id);
      if (!p || p.x !== b.x || p.y !== b.y) changed = true;
      from.set(b.id, p ?? (b.parent ? prev.get(b.parent) : undefined) ?? { x: b.x, y: b.y });
    }
    if (!prev.size || !changed || dragging || reducedMotion()) {
      // Tanpa animasi: pastikan tidak ada simpul yang tertinggal di posisi animasi yang terpotong
      if (interrupted.current) paint(target);
      interrupted.current = false;
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    interrupted.current = true;
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / 320);
      const e = 1 - (1 - t) ** 3;
      const cur = new Map<string, Pt>();
      for (const b of boxes) {
        const f = from.get(b.id)!;
        cur.set(b.id, { x: f.x + (b.x - f.x) * e, y: f.y + (b.y - f.y) * e });
      }
      paint(cur, t < 1 ? e : undefined);
      live.current = cur;
      if (t < 1) raf = requestAnimationFrame(step);
      else interrupted.current = false;
    };
    step();
    return () => {
      cancelAnimationFrame(raf);
      for (const el of nodes.values()) if (el) el.style.opacity = "";
    };
  }, [boxes, byId, dragging]);

  function zoomAt(px: number, py: number, factor: number) {
    setView((v) => {
      const base = v ?? fit;
      if (!base) return v;
      const k = clampK(base.k * factor);
      const r = k / base.k;
      return { k, x: px - (px - base.x) * r, y: py - (py - base.y) * r };
    });
  }
  const zoomBy = (factor: number) => size && zoomAt(size.w / 2, (size.h - BAR) / 2, factor);

  // Pindah pandangan dengan halus (dipakai saat simpul diketuk di HP)
  const fly = useRef(0);
  function flyTo(target: View) {
    cancelAnimationFrame(fly.current);
    const from = view;
    if (!from) return;
    const t0 = performance.now();
    const instant = reducedMotion();
    const step = () => {
      const t = instant ? 1 : Math.min(1, (performance.now() - t0) / 340);
      const e = 1 - (1 - t) ** 3;
      setView({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, k: from.k + (target.k - from.k) * e });
      if (t < 1) fly.current = requestAnimationFrame(step);
    };
    fly.current = requestAnimationFrame(step);
  }

  /** Pandangan yang menampilkan simpul + cabangnya di atas kartu penjelasan, dengan ukuran yang terbaca. */
  function followView(b: Box): View | null {
    if (!size || !view) return null;
    const k = Math.max(view.k, readableK(narrow));
    const sub = boundsOf(boxes.filter((x) => x.id === b.id || x.id.startsWith(b.id + ".")));
    const pad = 16;
    const areaH = size.h * 0.56;
    const sw = (sub.maxX - sub.minX) * k;
    const sh = (sub.maxY - sub.minY) * k;
    return {
      k,
      x: sw <= size.w - pad * 2 ? (size.w - sw) / 2 - sub.minX * k : pad - sub.minX * k,
      y: sh <= areaH - pad * 2 ? (areaH - sh) / 2 - sub.minY * k : areaH / 2 - (b.y + b.h / 2) * k,
    };
  }

  // Setelah simpul diketuk di HP (dan cabangnya dibuka), arahkan pandangan ke sana begitu tata letaknya jadi.
  const follow = useRef<string | null>(null);
  const onFollow = useEffectEvent(() => {
    const b = follow.current ? byId.get(follow.current) : undefined;
    if (!b) return;
    follow.current = null;
    const target = followView(b);
    if (target) flyTo(target);
  });
  useEffect(() => onFollow(), [byId, selected]);

  /** Simpan posisi sekarang supaya membuka/menutup cabang atau memindah simpul tidak membuat peta melompat. */
  function freeze() {
    if (!viewState && view) setView(view);
  }

  function toggle(id: string) {
    freeze();
    setCollapsed((prev) => {
      const next = new Set(prev ?? collapsed);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const anyCollapsed = boxes.some((b) => b.hidden > 0);
  function expandOrCollapseAll() {
    setCollapsed(anyCollapsed ? new Set() : new Set((tree.children ?? []).map((c, i) => (c.children?.length ? `0.${i}` : "")).filter(Boolean)));
    setView(null);
  }

  function resetArrangement() {
    freeze();
    setOffsets({});
  }

  const onWheel = useEffectEvent((e: WheelEvent) => {
    e.preventDefault();
    cancelAnimationFrame(fly.current);
    setHint(false);
    const r = svgRef.current!.getBoundingClientRect();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1;
    // Cubit di touchpad dikirim sebagai gulir + Ctrl dengan delta kecil
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0015)));
  });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handler = (e: WheelEvent) => onWheel(e);
    svg.addEventListener("wheel", handler, { passive: false });
    return () => svg.removeEventListener("wheel", handler);
  }, [ready]);

  // ---------- Seret simpul, geser peta, cubit (mouse, sentuh, pena) ----------
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<Gesture | null>(null);
  const hold = useRef(0);

  function local(e: React.PointerEvent): Pt {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function capture(pointerId: number) {
    try {
      svgRef.current?.setPointerCapture(pointerId);
    } catch {
      // pointer sudah dilepas
    }
  }

  function startDrag(id: string, start: Pt, hit: Element | null, pointerId: number) {
    freeze();
    setHint(false);
    setSelected(null);
    setDragging(id);
    gesture.current = { kind: "drag", id, start, base: offsets[id] ?? { x: 0, y: 0 }, moved: false, hit };
    capture(pointerId);
  }

  function onPointerDown(e: React.PointerEvent) {
    if ((e.pointerType === "mouse" && e.button !== 0) || !view) return;
    cancelAnimationFrame(fly.current);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    clearTimeout(hold.current);
    if (pointers.current.size === 1) {
      const hit = (e.target as Element).closest("[data-toggle],[data-id]");
      const id = hit?.getAttribute("data-id");
      // Akar tidak dipindah (menyeretnya = menggeser peta)
      const node = id && id !== "0" ? id : null;
      const touch = e.pointerType === "touch";
      gesture.current = { kind: "press", start: p, v: view, hit, node, pointerId: e.pointerId, touch };
      if (node && touch) {
        hold.current = window.setTimeout(() => {
          const g = gesture.current;
          if (g?.kind !== "press" || g.node !== node) return;
          navigator.vibrate?.(12);
          startDrag(node, g.start, g.hit, g.pointerId);
        }, HOLD_MS);
      }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const g = gesture.current;
      const v = g?.kind === "pinch" ? g.last : view;
      if (g?.kind === "drag") setDragging(null);
      gesture.current = { kind: "pinch", d: dist(a, b) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v, last: v };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (g?.kind === "press") {
      if (dist(p, g.start) < (g.touch ? 8 : 5)) return;
      clearTimeout(hold.current);
      setHint(false);
      // Mouse/pena: seret simpul = pindahkan simpul. Sentuh: geser dulu = geser peta (pindah simpul lewat tahan).
      if (g.node && !g.touch) return startDrag(g.node, g.start, g.hit, e.pointerId);
      gesture.current = { kind: "pan", start: g.start, v: g.v };
      setGrabbing(true);
      capture(e.pointerId);
      return onPointerMove(e);
    }
    if (g?.kind === "pan") {
      setView({ ...g.v, x: g.v.x + p.x - g.start.x, y: g.v.y + p.y - g.start.y });
    } else if (g?.kind === "drag") {
      const k = view?.k ?? 1;
      const next = { x: g.base.x + (p.x - g.start.x) / k, y: g.base.y + (p.y - g.start.y) / k };
      g.moved = true;
      setOffsets((o) => ({ ...o, [g.id]: next }));
    } else if (g?.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const k = clampK((g.v.k * dist(a, b)) / g.d);
      const r = k / g.v.k;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      // Titik di bawah jari tetap di bawah jari, lalu ikut bergeser bersama titik tengah kedua jari
      g.last = { k, x: mid.x - (g.mid.x - g.v.x) * r, y: mid.y - (g.mid.y - g.v.y) * r };
      setView(g.last);
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    clearTimeout(hold.current);
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    const tap = e.type === "pointerup";
    if (g?.kind === "press" && tap) activate(g.hit);
    if (g?.kind === "drag") {
      setDragging(null);
      // Ditahan tanpa digeser (layar sentuh) = ketuk biasa
      if (!g.moved && tap) activate(g.hit);
    }
    setGrabbing(false);
    const rest = [...pointers.current.values()];
    if (g?.kind === "pinch" && rest.length === 1) gesture.current = { kind: "pan", start: rest[0], v: g.last };
    else if (!rest.length) gesture.current = null;
  }

  /** Ketuk/klik: tombol ciutkan, simpul (tampilkan penjelasan), atau latar (tutup penjelasan). */
  function activate(hit: Element | null) {
    const t = hit?.getAttribute("data-toggle");
    if (t) return toggle(t);
    const id = hit?.getAttribute("data-id");
    if (!id) return setSelected(null);
    setFocusId(id);
    // Layar sentuh (HP/tablet): ketuk = buka cabang yang diciutkan + pusatkan pandangan ke sana
    const touch = narrow || coarse;
    const closed = !!byId.get(id)?.hidden;
    if (touch && closed) toggle(id);
    if (touch) {
      if (selected === id && !closed) return setSelected(null);
      follow.current = id;
      return setSelected(id);
    }
    setSelected((s) => (s === id ? null : id));
  }

  // ---------- Keyboard ----------
  function focusNode(id: string) {
    setFocusId(id);
    svgRef.current?.querySelector<SVGGElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  }

  /** Geser peta seperlunya supaya simpul yang difokus keyboard terlihat. */
  function scrollToNode(b: Box) {
    if (!size || !view) return;
    const pad = 24;
    const sx = b.x * view.k + view.x;
    const sy = b.y * view.k + view.y;
    const sw = b.w * view.k;
    const sh = b.h * view.k;
    const dx = sx < pad ? pad - sx : sx + sw > size.w - pad ? size.w - pad - sx - sw : 0;
    const dy = sy < pad ? pad - sy : sy + sh > size.h - BAR ? size.h - BAR - sy - sh : 0;
    if (dx || dy) setView({ ...view, x: view.x + dx, y: view.y + dy });
  }

  /** Navigasi pohon pada simpul yang difokus (seperti daftar pohon biasa); true bila tombolnya terpakai. */
  function nodeKey(key: string, b: Box) {
    const sibs = boxes.filter((x) => x.parent === b.parent && x.side === b.side);
    // Panah menjauhi akar = masuk ke cabang (ke kiri untuk cabang di sisi kiri peta dua sisi)
    const outward = b.side > 0 ? "ArrowRight" : "ArrowLeft";
    const inward = b.side > 0 ? "ArrowLeft" : "ArrowRight";
    const side = b.depth === 0 && key === "ArrowLeft" ? -1 : b.side;
    const child = boxes.find((x) => x.parent === b.id && x.side === side);
    if (key === "Enter" || key === " ") setSelected((s) => (s === b.id ? null : b.id));
    else if (b.depth === 0 && (key === "ArrowRight" || key === "ArrowLeft")) {
      if (child) focusNode(child.id);
    } else if (key === outward) {
      if (b.hidden) toggle(b.id);
      else if (child) focusNode(child.id);
    } else if (key === inward) {
      if (b.kids && !b.hidden && b.depth > 0) toggle(b.id);
      else if (b.parent) focusNode(b.parent);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      const next = sibs[sibs.indexOf(b) + (key === "ArrowDown" ? 1 : -1)];
      if (next) focusNode(next.id);
    } else if (key === "Home") focusNode("0");
    else return false;
    return true;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const el = (e.target as Element).closest("[data-id]");
    const b = el ? byId.get(el.getAttribute("data-id")!) : undefined;
    if (b && nodeKey(e.key, b)) return e.preventDefault();
    if ((e.target as Element).closest("input")) return;
    if (e.key === "+" || e.key === "=") zoomBy(1.25);
    else if (e.key === "-") zoomBy(1 / 1.25);
    else if (e.key === "0") setView(null);
    else if (e.key === "Escape" && selected) setSelected(null);
    else return;
    e.preventDefault();
  }

  function onFocus(e: React.FocusEvent) {
    const id = (e.target as Element).getAttribute("data-id");
    const b = id ? byId.get(id) : undefined;
    if (!b) return;
    setFocusId(b.id);
    if ((e.target as Element).matches(":focus-visible")) scrollToNode(b);
  }

  // ---------- Layar penuh ----------
  useEffect(() => {
    const onChange = () => {
      setFull(document.fullscreenElement === frameRef.current);
      setView(null);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Cadangan tanpa Fullscreen API (iPhone): bingkai menutupi layar lewat CSS, Esc untuk keluar.
  useEffect(() => {
    if (!full || document.fullscreenElement) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [full]);

  async function toggleFull() {
    const el = frameRef.current;
    if (!el) return;
    setView(null);
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    if (full) return setFull(false);
    try {
      await el.requestFullscreen();
    } catch {
      setFull(true);
    }
  }

  async function download() {
    if (!family || !frameRef.current) return;
    setSaving(true);
    try {
      const blob = await renderPng(boxes, { family, colorsFrom: frameRef.current, footer: "mahasiswa.app" });
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Mind Map - ${name}`.replace(/[\\/:*?"<>|]+/g, " ").slice(0, 120) + ".png";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } finally {
      setSaving(false);
    }
  }

  // ---------- Gambar ----------
  const content = useMemo(() => {
    const related = (id: string) => !selected || id === selected || selected.startsWith(id + ".") || id.startsWith(selected + ".");
    return (
      <>
        <g>
          {boxes.map((c) => {
            const p = c.parent ? byId.get(c.parent) : null;
            if (!p) return null;
            const e = edgeStyle(c.depth);
            return (
              <path
                key={c.id}
                data-edge={c.id}
                d={edgePath(p, c)}
                pathLength={1}
                className={cn("mm-edge", intro && "mm-intro", !related(c.id) && "mm-dim")}
                style={{ "--c": `var(--${c.tone})`, "--d": c.depth, strokeWidth: e.width, strokeOpacity: e.opacity } as CSSProperties}
              />
            );
          })}
        </g>
        <g>
          {boxes.map((b) => {
            const s = b.s;
            const off = baseOffset(b.depth);
            return (
              <g
                key={b.id}
                data-id={b.id}
                role="treeitem"
                aria-level={b.depth + 1}
                aria-expanded={b.kids ? !b.hidden : undefined}
                aria-selected={b.id === selected}
                aria-label={b.node.label}
                tabIndex={b.id === focusId ? 0 : -1}
                transform={`translate(${b.x} ${b.y})`}
                className={cn(
                  "mm-node",
                  `mm-d${Math.min(b.depth, 2)}`,
                  intro && "mm-intro",
                  b.id === selected && "mm-sel",
                  b.id === dragging && "mm-lift",
                  !related(b.id) && "mm-dim",
                )}
                style={{ "--c": `var(--${b.tone})`, "--cs": `var(--${b.tone}-soft)`, "--d": b.depth } as CSSProperties}
              >
                <title>{b.node.label}</title>
                {off > 0 && <rect className="mm-base" y={off} width={b.w} height={b.h} rx={s.radius} />}
                <rect className="mm-box" width={b.w} height={b.h} rx={s.radius} />
                <text className="mm-text" style={{ fontSize: s.size, fontWeight: s.weight }}>
                  {b.lines.map((line, i) => (
                    <tspan key={i} x={b.w / 2} y={s.padY + s.lh * (i + 0.5)}>
                      {line}
                    </tspan>
                  ))}
                </text>
                {b.kids > 0 && b.depth > 0 && (
                  <g
                    data-toggle={b.id}
                    className={cn("mm-toggle", b.hidden > 0 && "is-closed")}
                    transform={`translate(${b.side > 0 ? b.w : 0} ${b.h / 2})`}
                  >
                    <circle className="mm-hit" r={coarse ? 22 : 15} />
                    <circle className="mm-dot" r={b.hidden > 9 ? 11 : 9.5} />
                    {b.hidden ? <text className="mm-count">{b.hidden}</text> : <path className="mm-minus" d="M-3.5 0h7" />}
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </>
    );
  }, [boxes, byId, selected, focusId, intro, dragging, coarse]);

  const picked = selected ? byId.get(selected) : undefined;
  const path = picked ? picked.id.split(".").map((_, i, parts) => byId.get(parts.slice(0, i + 1).join("."))!.node) : [];
  const crumbs = path.slice(0, -1).map((n) => n.label);
  let grid = 22 * (view?.k ?? 1);
  while (grid < 14) grid *= 2;
  const tool =
    "grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-50 pointer-coarse:size-11 [&_svg]:size-[18px]";
  const floating = "rounded-full border-2 border-line bg-card/90 backdrop-blur";
  const bar = cn(floating, "absolute bottom-3 flex items-center gap-0.5 p-1");

  return (
    <div
      ref={frameRef}
      onKeyDown={onKeyDown}
      className={cn(
        "mm-frame relative select-none overflow-hidden border-2 border-line bg-card font-sans",
        full && "is-full",
        full ? "fixed inset-0 z-[45] h-dvh w-full rounded-none border-0" : cn(className ?? MAP_HEIGHT, "rounded-3xl"),
      )}
      style={
        view
          ? {
              backgroundImage: "radial-gradient(circle, var(--line) 1.1px, transparent 1.6px)",
              backgroundSize: `${grid}px ${grid}px`,
              backgroundPosition: `${view.x}px ${view.y}px`,
            }
          : undefined
      }
    >
      {ready ? (
        <svg
          ref={svgRef}
          role="tree"
          aria-label={`Mind map ${name}`}
          className={cn("absolute inset-0 size-full touch-none [-webkit-touch-callout:none]", grabbing ? "cursor-grabbing" : dragging ? "cursor-move" : "cursor-grab")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
          onFocus={onFocus}
          onDoubleClick={(e) => !(e.target as Element).closest("[data-id]") && setView(null)}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{content}</g>
        </svg>
      ) : (
        <div className="grid h-full place-items-center text-muted">
          <Loader2 className="size-6 animate-spin" />
        </div>
      )}

      {ready && hint && (
        <p className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-76px)] rounded-2xl bg-raised/85 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
          <span className="pointer-coarse:hidden">Seret simpul untuk menyusun sendiri · seret latar untuk menggeser · gulir untuk zoom</span>
          <span className="hidden pointer-coarse:inline">Ketuk simpul untuk membuka cabangnya · tahan lalu geser untuk memindahkan · cubit untuk zoom</span>
        </p>
      )}

      {picked && (
        <div
          role="dialog"
          aria-label={picked.node.label}
          className="glass-panel fade-up absolute inset-x-3 bottom-[68px] max-h-[55%] select-text overflow-y-auto rounded-2xl p-4 sm:bottom-auto sm:left-auto sm:right-3 sm:top-16 sm:max-h-[calc(100%-150px)] sm:w-[340px]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {crumbs.length > 0 && <p className="truncate text-xs text-muted">{crumbs.join(" › ")}</p>}
              <h3 className="mt-0.5 text-[16px] font-bold leading-snug [overflow-wrap:anywhere]" style={{ color: picked.depth ? `var(--${picked.tone})` : undefined }}>
                {picked.node.label}
              </h3>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Tutup penjelasan" className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink pointer-coarse:size-11">
              <X className="size-[18px]" strokeWidth={1.6} />
            </button>
          </div>
          {picked.node.note ? (
            <Markdown className="mt-1.5 text-muted [--reading-size:14px] prose-p:my-0">{picked.node.note}</Markdown>
          ) : (
            <p className="mt-1.5 text-sm text-muted">Belum ada penjelasan untuk simpul ini.</p>
          )}
          {(picked.kids > 0 && picked.depth > 0) || actions ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {picked.kids > 0 && picked.depth > 0 && (
                <button
                  type="button"
                  onClick={() => toggle(picked.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold transition-colors hover:border-primary/60 pointer-coarse:h-11"
                >
                  {picked.hidden ? <Plus className="size-4" /> : <Minus className="size-4" />}
                  {picked.hidden ? `Tampilkan ${picked.kids} cabang` : "Ciutkan cabang"}
                </button>
              )}
              {actions?.(picked.node, path)}
            </div>
          ) : null}
        </div>
      )}

      {ready && (
        <>
          <button
            type="button"
            onClick={toggleFull}
            aria-label={full ? "Keluar dari layar penuh" : "Layar penuh"}
            title={full ? "Keluar dari layar penuh" : "Layar penuh"}
            className={cn(tool, floating, "absolute right-3 top-3 size-10 pointer-coarse:size-11")}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          <div className={cn(bar, "left-3")}>
            <button type="button" className={tool} onClick={() => setView(null)} aria-label="Pas ke layar" title="Pas ke layar (0)">
              <LocateFixed />
            </button>
            <button
              type="button"
              className={tool}
              onClick={expandOrCollapseAll}
              aria-label={anyCollapsed ? "Buka semua cabang" : "Ciutkan semua cabang"}
              title={anyCollapsed ? "Buka semua cabang" : "Ciutkan semua cabang"}
            >
              {anyCollapsed ? <UnfoldHorizontal /> : <FoldHorizontal />}
            </button>
            <button type="button" className={tool} onClick={download} disabled={saving} aria-label="Unduh gambar (PNG)" title="Unduh gambar (PNG)">
              {saving ? <Loader2 className="animate-spin" /> : <ImageDown />}
            </button>
            {arranged && (
              <button type="button" className={cn(tool, "pop-in")} onClick={resetArrangement} aria-label="Kembalikan susunan awal" title="Kembalikan susunan awal">
                <Undo2 />
              </button>
            )}
          </div>
          <div className={cn(bar, "right-3")}>
            <button type="button" className={tool} onClick={() => zoomBy(1 / 1.25)} disabled={view.k <= MIN_K} aria-label="Perkecil" title="Perkecil (−)">
              <Minus />
            </button>
            <input
              type="range"
              min={MIN_K * 100}
              max={MAX_K * 100}
              value={Math.round(view.k * 100)}
              onChange={(e) => zoomBy(Number(e.target.value) / 100 / view.k)}
              aria-label="Zoom"
              className="mx-1 hidden h-1.5 w-24 cursor-pointer accent-[var(--primary)] md:block"
            />
            <button type="button" className={tool} onClick={() => zoomBy(1.25)} disabled={view.k >= MAX_K} aria-label="Perbesar" title="Perbesar (+)">
              <Plus />
            </button>
            <span className="hidden w-11 pr-1 text-center text-xs font-semibold tabular-nums text-muted sm:block">{Math.round(view.k * 100)}%</span>
          </div>
        </>
      )}
    </div>
  );
}
