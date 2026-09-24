"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { Button } from "./ui";
import { SpeakButton } from "./Speak";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export type Card = {
  id: string;
  front: string;
  back: string;
  source?: string;
  vocab?: { ipa?: string; pos?: string; definition?: string; example?: string; exampleId?: string } | null;
};

const grades = [
  { g: 0, label: "Lupa", hint: "ulang", cls: "border-danger/40 text-danger hover:bg-danger-soft" },
  { g: 1, label: "Sulit", hint: "besok", cls: "border-sun/40 text-sun hover:bg-sun-soft" },
  { g: 2, label: "Bisa", hint: "3 hari+", cls: "border-primary/40 text-primary hover:bg-primary-soft" },
  { g: 3, label: "Mudah", hint: "lebih lama", cls: "border-line text-ink hover:bg-raised" },
];

export function FlashcardReview({ cards }: { cards: Card[] }) {
  const router = useRouter();
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);

  const card = queue[0];

  async function grade(g: number) {
    if (!card || busy) return;
    setBusy(true);
    try {
      await api(`/api/flashcards/${card.id}/review`, { json: { grade: g } });
      setFlipped(false);
      // Kartu "Lupa" diulang di akhir sesi.
      setQueue((q) => (g === 0 ? [...q.slice(1), q[0]] : q.slice(1)));
      if (g !== 0) setDone((d) => d + 1);
    } finally {
      setBusy(false);
    }
  }

  if (!card)
    return (
      <div className="rounded-2xl border border-line bg-card p-12 text-center">
        <p className="text-3xl font-semibold">Selesai.</p>
        <p className="mt-2 text-sm text-muted">{done} kartu direview. Kartu akan muncul lagi tepat sebelum kamu lupa.</p>
        <Button variant="secondary" className="mt-6" onClick={() => router.refresh()}>
          <RotateCw className="size-4" /> Muat ulang
        </Button>
      </div>
    );

  const v = card.vocab;
  const progress = done / (done + queue.length);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4 text-xs text-muted">
        <span className="truncate">{card.source}</span>
        <span className="shrink-0 tabular-nums">
          {done} / {done + queue.length}
        </span>
      </div>
      <div className="mb-5 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-primary transition-all" style={{ width: `${progress * 100}%` }} />
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), setFlipped((f) => !f))}
        className={cn("flip-card block h-80 w-full cursor-pointer select-none", flipped && "flipped")}
      >
        <div className="flip-inner relative h-full w-full">
          <div className="flip-face absolute inset-0 grid place-items-center rounded-2xl border border-line bg-card p-8 text-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">{v ? v.pos || "vocabulary" : "pertanyaan"}</p>
              <p className="mt-4 text-3xl font-semibold leading-tight">{card.front}</p>
              {v && (
                <div className="mt-2 flex items-center justify-center gap-1 text-muted">
                  <span className="font-mono text-sm">{v.ipa}</span>
                  <SpeakButton text={card.front} />
                </div>
              )}
              <p className="mt-8 text-xs text-muted">Ketuk atau tekan spasi untuk membalik</p>
            </div>
          </div>
          <div className="flip-face flip-back absolute inset-0 grid place-items-center overflow-y-auto rounded-2xl border border-primary-ink bg-primary p-8 text-center text-on-primary">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] opacity-70">{v ? "arti" : "jawaban"}</p>
              <p className="mt-3 text-2xl font-semibold leading-snug">{card.back}</p>
              {v?.definition && <p className="mt-2 text-sm opacity-80">{v.definition}</p>}
              {v?.example && (
                <p className="mt-4 border-t border-on-primary/20 pt-4 text-sm italic">
                  “{v.example}”{v.exampleId && <span className="mt-1 block not-italic opacity-70">{v.exampleId}</span>}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={cn("mt-5 grid grid-cols-4 gap-2 transition", !flipped && "pointer-events-none opacity-35")}>
        {grades.map((b) => (
          <button
            key={b.g}
            disabled={busy}
            onClick={() => grade(b.g)}
            className={cn("rounded-xl border bg-card py-2.5 text-sm font-semibold transition disabled:opacity-60", b.cls)}
          >
            {b.label}
            <span className="block text-[10px] font-normal opacity-70">{b.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
