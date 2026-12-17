"use client";

import { FoldHorizontal, ImageDown, Loader2, LocateFixed, Maximize, Minimize, Minus, Plus, Undo2, UnfoldHorizontal } from "lucide-react";
import type { MindNode } from "@/lib/mindmap";
import { cn } from "@/lib/utils";
import { MAP_HEIGHT, MAX_K, MIN_K } from "./mindmap/model";
import { useMindMap } from "./mindmap/useMindMap";
import { MindMapCanvas } from "./mindmap/MindMapCanvas";
import { MindMapInfoCard } from "./mindmap/MindMapInfoCard";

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
  const {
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
  } = useMindMap({ tree, name, storageKey });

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
      {ready && view ? (
        <MindMapCanvas
          svgRef={svgRef}
          boxes={boxes}
          byId={byId}
          view={view}
          name={name}
          selected={selected}
          focusId={focusId}
          intro={intro}
          dragging={dragging}
          grabbing={grabbing}
          coarse={coarse}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onFocus={onFocus}
          onResetView={() => setView(null)}
        />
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

      {picked && <MindMapInfoCard picked={picked} path={path} crumbs={crumbs} actions={actions} onClose={() => setSelected(null)} onToggle={toggle} />}

      {ready && view && (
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
