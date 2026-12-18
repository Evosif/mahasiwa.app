"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { FlatIcon, type FlatIconName } from "./FlatIcon";

/**
 * Keadaan menunggu di dalam popup — gaya Duolingo 2019 (tanpa maskot): cincin tebal bergaris putus-putus yang
 * berputar pelan mengelilingi ikon flat, pesan yang berganti pelan, lalu bilah tebal 16px. Bila `progress` (0–1)
 * diberikan (sedang mengunggah file), dipakai bilah progres nyata, bukan potongan yang meluncur.
 */
export function LoadingState({
  icon,
  messages,
  sub,
  progress,
  className,
}: {
  icon: FlatIconName;
  /** Satu pesan atau beberapa yang berganti tiap ±2,8 detik. */
  messages: string[];
  /** Kalimat kecil di bawah pesan (tenang, tanpa menekan). */
  sub?: string;
  /** 0–1 saat unggah file; kosongkan untuk proses AI yang lamanya tidak diketahui. */
  progress?: number;
  className?: string;
}) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % messages.length), 2800);
    return () => clearInterval(t);
  }, [messages.length]);
  const msg = messages[Math.min(i, messages.length - 1)] ?? "";

  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center pb-1 pt-4 text-center", className)}>
      <div className="relative grid size-[88px] place-items-center" aria-hidden>
        {/* Cincin dua lapis: trek lembut + garis putus-putus jingga yang berputar pelan */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
          <circle cx="50" cy="50" r="43" fill="none" stroke="var(--primary-soft)" strokeWidth="9" />
          <circle
            className="load-ring"
            cx="50"
            cy="50"
            r="43"
            fill="none"
            stroke="var(--flat-orange)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="40 22 16 22 72 22"
          />
        </svg>
        <FlatIcon name={icon} className="size-9" />
      </div>
      <p key={msg} className="fade-up mt-4 text-[15px] font-bold leading-snug text-ink">
        {msg}
      </p>
      {sub && <p className="mt-1 max-w-[19rem] text-[13px] leading-relaxed text-muted">{sub}</p>}
      {progress === undefined ? (
        <div className="mt-5 h-4 w-full max-w-[280px] overflow-hidden rounded-full bg-raised" aria-hidden>
          <div className="load-bar h-full rounded-full" style={{ background: "var(--flat-orange)" }} />
        </div>
      ) : (
        <div
          role="progressbar"
          aria-label={msg}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="mt-5 h-4 w-full max-w-[280px] overflow-hidden rounded-full bg-raised"
        >
          <div
            className="meter-fill relative h-full rounded-full transition-[width]"
            style={{ width: `${Math.max(Math.round(progress * 100), 6)}%`, background: "var(--flat-orange)" }}
          />
        </div>
      )}
    </div>
  );
}
