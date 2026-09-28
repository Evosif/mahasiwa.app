"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Paragraf pengantar materi. Di HP dipotong 2 baris (+ "Selengkapnya") supaya daftar bab langsung terlihat. */
export function LeadText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 110;
  return (
    <div className="mt-2 max-w-[80ch] sm:mt-2.5">
      <p className={cn("leading-relaxed text-muted", long && !open && "max-sm:line-clamp-2")}>{text}</p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-0.5 text-sm font-semibold text-primary pointer-coarse:min-h-[36px] sm:hidden"
        >
          {open ? "Lebih sedikit" : "Selengkapnya"}
        </button>
      )}
    </div>
  );
}
