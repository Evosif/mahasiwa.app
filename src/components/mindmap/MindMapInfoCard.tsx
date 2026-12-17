"use client";

import { Minus, Plus, X } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import type { MindNode } from "@/lib/mindmap";
import type { Box } from "@/lib/mindmap-layout";

/** Kartu penjelasan simpul yang dipilih + tombol ciutkan/buka cabang dan aksi tambahan. */
export function MindMapInfoCard({
  picked,
  path,
  crumbs,
  actions,
  onClose,
  onToggle,
}: {
  picked: Box;
  path: MindNode[];
  crumbs: string[];
  actions?: (node: MindNode, path: MindNode[]) => React.ReactNode;
  onClose: () => void;
  onToggle: (id: string) => void;
}) {
  return (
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
        <button type="button" onClick={onClose} aria-label="Tutup penjelasan" className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink pointer-coarse:size-11">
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
              onClick={() => onToggle(picked.id)}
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
  );
}
