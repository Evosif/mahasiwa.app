"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { MindNode } from "@/lib/mindmap";
import { applyOffsets, boundsOf, canvasMeasure, edgePath, layoutTree, renderPng, type Box } from "@/lib/mindmap-layout";
import {
  BAR,
  HOLD_MS,
  clampK,
  dist,
  fitView,
  initialCollapsed,
  loadOffsets,
  readableK,
  reducedMotion,
  type Gesture,
  type Pt,
  type Size,
  type View,
} from "./model";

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

/**
 * Seluruh state & interaksi Mind Map: tata letak, animasi simpul, zoom/geser/cubit, seret simpul, keyboard,
 * layar penuh, dan unduh PNG. Komponen `MindMapView` hanya merender hasilnya.
 */
export function useMindMap({ tree, name, storageKey }: { tree: MindNode; name: string; storageKey?: string }) {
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

  return {
    frameRef,
    svgRef,
    ready,
    view,
    boxes,
    byId,
    selected,
    focusId,
    setSelected,
    toggle,
    dragging,
    grabbing,
    full,
    intro,
    hint,
    saving,
    coarse,
    anyCollapsed,
    arranged,
    toggleFull,
    download,
    expandOrCollapseAll,
    resetArrangement,
    zoomBy,
    setView,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown,
    onFocus,
  };
}
