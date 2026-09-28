"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { setDisplay, useDisplay, type ReadWidth, type TextSize } from "@/lib/display";

const SIZES: { value: TextSize; px: number; title: string }[] = [
  { value: "sm", px: 13, title: "Kecil" },
  { value: "md", px: 15, title: "Normal" },
  { value: "lg", px: 17, title: "Besar" },
  { value: "xl", px: 19, title: "Sangat besar" },
];
const WIDTHS: { value: ReadWidth; label: string }[] = [
  { value: "nyaman", label: "Nyaman" },
  { value: "lebar", label: "Lebar" },
];

const seg = "rounded-lg font-semibold transition-colors pointer-coarse:min-h-[44px]";

/** Tombol "Aa": atur ukuran teks & lebar baris langsung dari halaman baca (sama dengan Pengaturan Tampilan di Profil). */
export function ReadingSettings({ variant = "pill" }: { variant?: "pill" | "toolbar" }) {
  const d = useDisplay();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={root} className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Atur ukuran teks"
        title="Atur ukuran teks"
        className={cn(
          variant === "pill"
            ? cn(
                "flex h-10 items-baseline gap-0.5 rounded-full border-2 px-3.5 pt-[7px] font-bold transition-colors pointer-coarse:h-[44px] pointer-coarse:pt-[9px]",
                open ? "border-primary/50 bg-primary-soft text-primary" : "border-line bg-card text-ink hover:border-primary/50",
              )
            : cn(
                "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors pointer-coarse:h-[42px]",
                open ? "bg-primary-soft text-primary" : "text-muted hover:bg-raised hover:text-ink",
              ),
        )}
      >
        {variant === "pill" ? (
          <>
            <span className="text-xs">A</span>
            <span className="text-base">A</span>
          </>
        ) : (
          <>
            <span className="font-semibold">
              <span className="text-[11px]">A</span>A
            </span>
            Teks
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </>
        )}
      </button>
      {open && (
        <div
          className={cn(
            "animate-in absolute top-full z-20 mt-2 w-[272px] rounded-2xl border-2 border-line bg-card p-4 shadow-xl",
            variant === "pill" ? "right-0" : "left-0",
          )}
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">Ukuran teks</p>
          <div role="group" aria-label="Ukuran teks" className="grid grid-cols-4 gap-1 rounded-xl bg-raised p-1">
            {SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                title={s.title}
                aria-label={s.title}
                aria-pressed={d.text === s.value}
                onClick={() => setDisplay("text", s.value)}
                style={{ fontSize: s.px }}
                className={cn(seg, "h-10", d.text === s.value ? "bg-card text-primary shadow-sm" : "text-muted hover:text-ink")}
              >
                Aa
              </button>
            ))}
          </div>
          {/* Lebar baris hanya terasa di layar lebar (tablet mendatar / laptop) */}
          <div className="hidden md:block">
            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.08em] text-muted">Lebar baris</p>
            <div role="group" aria-label="Lebar baris" className="grid grid-cols-2 gap-1 rounded-xl bg-raised p-1">
              {WIDTHS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  aria-pressed={d.width === w.value}
                  onClick={() => setDisplay("width", w.value)}
                  className={cn(seg, "h-9 text-sm", d.width === w.value ? "bg-card text-primary shadow-sm" : "text-muted hover:text-ink")}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
