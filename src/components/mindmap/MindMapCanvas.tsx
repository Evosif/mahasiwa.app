"use client";

import { useMemo, type CSSProperties, type RefObject } from "react";
import { baseOffset, edgePath, edgeStyle, type Box } from "@/lib/mindmap-layout";
import { cn } from "@/lib/utils";
import type { View } from "./model";

type Props = {
  svgRef: RefObject<SVGSVGElement | null>;
  boxes: Box[];
  byId: Map<string, Box>;
  view: View;
  name: string;
  selected: string | null;
  focusId: string;
  intro: boolean;
  dragging: string | null;
  grabbing: boolean;
  coarse: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onFocus: (e: React.FocusEvent) => void;
  onResetView: () => void;
};

/** Kanvas SVG mind map: garis cabang dan semua simpul (termasuk tombol ciutkan cabang). */
export function MindMapCanvas({
  svgRef,
  boxes,
  byId,
  view,
  name,
  selected,
  focusId,
  intro,
  dragging,
  grabbing,
  coarse,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onFocus,
  onResetView,
}: Props) {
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

  return (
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
      onDoubleClick={(e) => !(e.target as Element).closest("[data-id]") && onResetView()}
    >
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{content}</g>
    </svg>
  );
}
