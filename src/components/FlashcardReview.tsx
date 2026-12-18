"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, RotateCw } from "lucide-react";
import { Markdown } from "./Markdown";
import { Button, ErrorText } from "./ui";
import { DailyGoalNote } from "./DailyGoalNote";
import { playSound } from "@/lib/sound";
import type { XpStatus } from "@/lib/xp";
import { api } from "@/lib/fetcher";
import { intervalLabel, nextInterval, schedule, type Grade, type SrsState } from "@/lib/srs";
import { cn } from "@/lib/utils";

export type Card = {
  id: string;
  front: string;
  back: string;
  source?: string;
  srs?: SrsState;
};

const grades: { g: Grade; label: string; cls: string }[] = [
  { g: 0, label: "Lupa", cls: "text-danger hover:border-danger/50" },
  { g: 1, label: "Sulit", cls: "text-sun hover:border-sun/50" },
  { g: 2, label: "Bisa", cls: "text-primary hover:border-primary/50" },
  { g: 3, label: "Mudah", cls: "text-success hover:border-success/50" },
];

/** Isi kartu (boleh berisi rumus LaTeX); ukuran huruf mengikuti pembungkusnya. */
function CardText({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className}>
      <Markdown className="flashcard-text chat-markdown">{children}</Markdown>
    </div>
  );
}

/** Kartu besar yang dibalik saat diklik/diketuk (Spasi/Enter saat terfokus). Beri `key` per kartu agar kartu baru mulai dari depan. */
export function FlipCard({ front, back, flipped, onFlip }: { front: string; back: string; flipped: boolean; onFlip: () => void }) {
  const face = "flip-face absolute inset-0 flex flex-col rounded-3xl border-2 bg-card px-5 py-7 text-center sm:px-10";
  const hint = (clickText: string, tapText: string) => (
    <p className="mt-4 shrink-0 text-xs text-muted">
      <span className="pointer-coarse:hidden">{clickText}</span>
      <span className="hidden pointer-coarse:inline">{tapText}</span>
    </p>
  );
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={flipped ? "Kembali ke pertanyaan" : "Lihat jawaban"}
      onClick={onFlip}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), onFlip())}
      className={cn("flip-card block h-[340px] w-full cursor-pointer select-none rounded-3xl sm:h-[380px]", flipped && "flipped")}
    >
      <div className="flip-inner relative h-full w-full">
        <div className={cn(face, "border-line shadow-[0_4px_0_var(--line)]")}>
          <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto">
            <div className="w-full">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Pertanyaan</p>
              <CardText className="mt-3 font-display text-[20px] font-bold leading-snug sm:text-[24px]">{front}</CardText>
            </div>
          </div>
          {hint("Klik untuk lihat jawaban", "Ketuk untuk lihat jawaban")}
        </div>
        <div className={cn(face, "flip-back border-primary/50 shadow-[0_4px_0_var(--primary-ink)]")}>
          <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto">
            <div className="w-full">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Jawaban</p>
              <CardText className="mt-3 text-[16px] leading-relaxed sm:text-[18px]">{back}</CardText>
            </div>
          </div>
          {hint("Klik untuk kembali ke pertanyaan", "Ketuk untuk kembali ke pertanyaan")}
        </div>
      </div>
    </div>
  );
}

/** Sesi ulas (SM-2): balik kartu lalu nilai seberapa ingat. `onFinish` menampilkan tombol "Kembali" di akhir sesi. */
export function FlashcardReview({ cards, onFinish }: { cards: Card[]; onFinish?: () => void }) {
  const router = useRouter();
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Status target harian terakhir dari server + apakah target tercapai di sesi ini (untuk perayaan di akhir)
  const [status, setStatus] = useState<XpStatus | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  const card = queue[0];

  // Keyboard (seperti Anki): Spasi/Enter = balik kartu, 1–4 = Lupa/Sulit/Bisa/Mudah setelah jawaban terlihat.
  // FlipCard yang sedang fokus sudah menangani Spasi/Enter sendiri (defaultPrevented), jadi tidak dibalik dua kali.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!card || busy || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
    if ((e.key === " " || e.key === "Enter") && !target.closest("button, a")) {
      e.preventDefault();
      setFlipped((f) => !f);
      return;
    }
    const n = "1234".indexOf(e.key);
    if (flipped && n >= 0) {
      e.preventDefault();
      void grade(n as Grade);
    }
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  async function grade(g: Grade) {
    if (!card || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await api<{ status?: XpStatus | null }>(`/api/flashcards/${card.id}/review`, { json: { grade: g } });
      const reached = celebrate || !!res.status?.reachedNow;
      if (res.status) setStatus(res.status);
      setCelebrate(reached);
      // Bunyi: kartu terakhir → perayaan; kartu yang diingat (Bisa/Mudah) → bunyi "benar" pendek
      if (g !== 0 && queue.length === 1) playSound(reached ? "target" : "selesai");
      else if (g >= 2) playSound("benar");
      setFlipped(false);
      // Kartu "Lupa" diulang di akhir sesi (keadaan pengulangannya ikut diperbarui untuk label jarak)
      setQueue((q) => {
        if (g !== 0) return q.slice(1);
        const { ease, interval, repetitions } = schedule(q[0].srs ?? {}, 0);
        return [...q.slice(1), { ...q[0], srs: { ease, interval, repetitions } }];
      });
      if (g !== 0) setDone((d) => d + 1);
    } catch (err) {
      // Kartu tetap di tempat supaya bisa dinilai lagi (mis. koneksi putus sesaat)
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!card)
    return (
      <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-line bg-card px-5 py-8 text-center shadow-[0_4px_0_var(--line)] sm:px-6 sm:py-12">
        <span className="pop-in grid size-16 place-items-center rounded-2xl bg-success-soft text-success">
          <CircleCheck className="size-7" />
        </span>
        <h2 className="mt-5 text-[22px] font-bold sm:text-2xl">Sesi selesai</h2>
        <p className="mt-1 max-w-md text-muted">{done} kartu diulas. Kartu akan muncul lagi tepat sebelum kamu lupa.</p>
        {status && <DailyGoalNote status={{ ...status, reachedNow: celebrate }} className="mt-5 w-full max-w-sm text-left" />}
        {onFinish ? (
          <Button size="lg" className="mt-6 h-12 w-full px-8 sm:w-auto" onClick={onFinish}>Kembali</Button>
        ) : (
          <Button variant="secondary" size="lg" className="mt-6 h-12 w-full sm:w-auto" onClick={() => router.refresh()}>
            <RotateCw className="size-4" /> Muat ulang
          </Button>
        )}
      </div>
    );

  const progress = done / (done + queue.length);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4 text-sm font-semibold text-muted">
        <span className="truncate">{card.source}</span>
        <span className="shrink-0 tabular-nums">
          {done} / {done + queue.length}
        </span>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress * 100}%` }} />
      </div>

      <FlipCard key={card.id} front={card.front} back={card.back} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />

      <div className="mt-6 min-h-[60px]">
        {flipped ? (
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {grades.map((b) => (
              <button
                key={b.g}
                type="button"
                disabled={busy}
                onClick={() => grade(b.g)}
                className={cn(
                  "btn-3d-line rounded-2xl border-2 border-line bg-card py-2 text-sm font-bold transition-colors disabled:opacity-60 pointer-coarse:min-h-[52px]",
                  b.cls,
                )}
              >
                {b.label}
                <span className="block text-[11px] font-medium text-muted">{intervalLabel(nextInterval(card.srs ?? {}, b.g))}</span>
              </button>
            ))}
          </div>
        ) : (
          <Button size="lg" className="h-12 w-full" onClick={() => setFlipped(true)}>
            Lihat Jawaban
          </Button>
        )}
      </div>
      {error && (
        <div className="mt-3">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <p className="mt-3 text-center text-xs text-muted max-lg:hidden">
        {flipped ? "Tombol 1–4 = Lupa / Sulit / Bisa / Mudah · Spasi = balik kartu" : "Spasi atau Enter = lihat jawaban"}
      </p>
    </div>
  );
}
