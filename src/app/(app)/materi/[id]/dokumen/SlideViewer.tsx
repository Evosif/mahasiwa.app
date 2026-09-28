"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minimize } from "lucide-react";
import type { Deck, SlidePara, SlideShape } from "@/lib/pptx";
import { cn } from "@/lib/utils";

/** Kecerahan relatif warna hex (0 gelap – 1 terang). */
function light(hex?: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "");
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

const pos = (s: SlideShape): CSSProperties => ({ position: "absolute", left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` });

/**
 * Penampil slide PPTX (seperti penampil Office di pelajarin.ai): slide 16:9 berlatar putih, kotak teks, gambar, dan tabel
 * pada posisi aslinya; ukuran huruf mengikuti lebar slide (satuan cqw). Navigasi ‹ ›, panah keyboard, dan layar penuh.
 */
export function SlideViewer({ deck, mediaBase }: { deck: Deck; mediaBase: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const n = deck.slides.length;
  const slide = deck.slides[i];
  const ratio = deck.width / deck.height;
  const widthPt = deck.width / 12700;
  const size = (pt: number) => `calc(${pt} / ${widthPt} * 100cqw)`;
  const dark = light(slide?.bg) < 0.45;
  const font = (title: boolean) => `${(title ? deck.fonts.title : deck.fonts.body) || "Calibri"}, Carlito, "Segoe UI", Arial, sans-serif`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable=true]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") setI((x) => Math.min(x + 1, n - 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((x) => Math.max(x - 1, 0));
    };
    const onFull = () => setFull(document.fullscreenElement === frame.current);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFull);
    };
  }, [n]);

  if (!slide) return <p className="rounded-3xl border-2 border-line bg-card p-8 text-center text-sm text-muted">Presentasi ini tidak berisi slide.</p>;

  function para(p: SlidePara, k: number, title: boolean) {
    const pt = Math.max(...p.runs.map((r) => r.sz ?? 0), 0) || (title ? 36 : 20);
    return (
      <p key={k} style={{ margin: 0, textAlign: p.align === "ctr" ? "center" : p.align === "r" ? "right" : p.align === "just" ? "justify" : "left", marginLeft: size(p.level * 24 + (p.bullet ? 14 : 0)), textIndent: p.bullet ? size(-14) : undefined, fontSize: size(pt), lineHeight: 1.18, paddingBottom: size(pt * 0.25) }}>
        {p.bullet && <span aria-hidden>•&nbsp;</span>}
        {p.runs.map((r, j) =>
          r.t === "\n" ? (
            <br key={j} />
          ) : (
            <span
              key={j}
              style={{
                fontWeight: r.b || title ? 700 : undefined,
                fontStyle: r.i ? "italic" : undefined,
                textDecoration: r.u ? "underline" : undefined,
                fontSize: r.sz ? size(r.sz) : undefined,
                // Warna yang hampir sama dengan latar diganti agar tetap terbaca
                color: r.color && Math.abs(light(r.color) - light(slide.bg)) > 0.25 ? r.color : undefined,
              }}
            >
              {r.t}
            </span>
          ),
        )}
      </p>
    );
  }

  const nav = "grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-raised disabled:opacity-35 pointer-coarse:size-11";

  return (
    <div ref={frame} className={cn("overflow-hidden rounded-3xl border-2 border-line bg-card", full && "flex h-full flex-col rounded-none border-0 bg-black")}>
      <div className={cn("bg-[#111] p-2 sm:p-4", full && "grid flex-1 place-items-center")}>
        <div
          key={i}
          role="img"
          aria-label={`Slide ${i + 1} dari ${n}`}
          className="relative mx-auto overflow-hidden shadow-lg"
          style={{
            aspectRatio: String(ratio),
            width: full ? `min(100%, calc((100dvh - 88px) * ${ratio}))` : "100%",
            containerType: "inline-size",
            background: slide.bg,
            color: dark ? "#ffffff" : "#1f2937",
          }}
        >
          {slide.shapes.map((s, k) =>
            s.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element -- gambar privat dari dalam file PPTX
              <img key={k} src={mediaBase + encodeURIComponent(s.media)} alt="" loading="lazy" style={{ ...pos(s), objectFit: "contain" }} />
            ) : s.kind === "table" ? (
              <div key={k} style={{ ...pos(s), overflow: "hidden" }}>
                <table style={{ width: "100%", height: "100%", borderCollapse: "collapse", fontSize: size(14), fontFamily: font(false) }}>
                  <tbody>
                    {s.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((c, cI) => (
                          <td key={cI} style={{ border: "1px solid rgba(128,128,128,.5)", padding: size(4), fontWeight: r === 0 ? 700 : undefined }}>
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                key={k}
                style={{
                  ...pos(s),
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: s.anchor === "ctr" ? "center" : s.anchor === "b" ? "flex-end" : "flex-start",
                  background: s.fill,
                  padding: `${size(4)} ${size(8)}`,
                  overflow: "hidden",
                  fontFamily: font(s.title),
                }}
              >
                {s.paras.map((p, pk) => para(p, pk, s.title))}
              </div>
            ),
          )}
        </div>
      </div>
      <div className={cn("flex items-center justify-between gap-2 border-t-2 border-line px-2 py-1.5", full && "border-white/10 bg-black text-white")}>
        <span className="w-10" aria-hidden />
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setI((x) => Math.max(x - 1, 0))} disabled={i === 0} aria-label="Slide sebelumnya" className={cn(nav, full && "text-white hover:bg-white/10")}>
            <ChevronLeft className="size-5" />
          </button>
          <span className="min-w-[120px] text-center text-xs font-bold uppercase tracking-[0.06em] tabular-nums">
            Slide {i + 1} dari {n}
          </span>
          <button type="button" onClick={() => setI((x) => Math.min(x + 1, n - 1))} disabled={i >= n - 1} aria-label="Slide berikutnya" className={cn(nav, full && "text-white hover:bg-white/10")}>
            <ChevronRight className="size-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : frame.current?.requestFullscreen?.())}
          aria-label={full ? "Keluar layar penuh" : "Layar penuh"}
          className={cn(nav, full && "text-white hover:bg-white/10")}
        >
          {full ? <Minimize className="size-[18px]" /> : <Maximize className="size-[18px]" />}
        </button>
      </div>
    </div>
  );
}
