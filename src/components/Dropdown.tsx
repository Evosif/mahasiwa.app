"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

/** Pengganti <select> dengan daftar pilihan yang bisa diberi gaya. */
export function Dropdown<T extends string>({
  value,
  options,
  onChange,
  className,
  placeholder,
  chevron = "down",
  "aria-label": ariaLabel,
}: {
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  className?: string;
  /** Teks abu bila `value` belum ada di pilihan. */
  placeholder?: string;
  /** "updown" untuk pilihan seperti combobox (mis. mata kuliah). */
  chevron?: "down" | "updown";
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = options.find((o) => o.value === value) ?? (placeholder ? undefined : options[0]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function show() {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }
  function pick(v: T) {
    onChange(v);
    setOpen(false);
  }
  function onKey(e: React.KeyboardEvent) {
    if (!options.length) return;
    if (e.key === "Escape") {
      // Esc hanya menutup daftar, bukan popup (Modal) tempat dropdown ini berada
      if (open) e.stopPropagation();
      return setOpen(false);
    }
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (!open) return show();
    if (e.key === "ArrowDown") setHi((i) => (i + 1) % options.length);
    else if (e.key === "ArrowUp") setHi((i) => (i - 1 + options.length) % options.length);
    else pick(options[hi].value);
  }

  return (
    <div ref={root} className="relative min-w-0">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={ariaLabel}
        className={cn("flex w-full items-center justify-between gap-2 text-left", open && "border-primary", className)}
      >
        <span className={cn("truncate", !current && "text-muted")}>{current?.label ?? placeholder}</span>
        {chevron === "updown" ? (
          <ChevronsUpDown className={cn("size-[18px] shrink-0 text-muted", open && "text-primary")} />
        ) : (
          <ChevronDown className={cn("size-[18px] shrink-0 text-muted transition-transform", open && "rotate-180 text-primary")} />
        )}
      </button>
      {open && (
        <ul
          id={id}
          role="listbox"
          className="animate-in absolute inset-x-0 top-full z-40 mt-2 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/10"
        >
          {options.map((o, i) => {
            const sel = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={sel}
                onMouseEnter={() => setHi(i)}
                onClick={() => pick(o.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm transition-colors active:bg-raised",
                  sel ? "font-semibold text-primary" : "text-ink",
                  i === hi && (sel ? "bg-primary-soft" : "bg-raised"),
                )}
              >
                <span className="min-w-0 break-words">{o.label}</span>
                {sel && <Check className="size-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
