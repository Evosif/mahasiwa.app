"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { FlipCard } from "@/components/FlashcardReview";

const nav =
  "inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised disabled:pointer-events-none disabled:text-muted disabled:opacity-60 pointer-coarse:h-[44px]";

/** Telusuri kartu satu per satu (klik = balik, ←/→ = pindah kartu), seperti tab "Semua Kartu". */
export function SharedDeck({ cards }: { cards: { id: string; front: string; back: string }[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  function go(i: number) {
    if (i < 0 || i >= cards.length) return;
    setIndex(i);
    setFlipped(false);
  }

  const card = cards[index];
  return (
    <div>
      <p className="mb-3 text-sm font-semibold tabular-nums text-muted">
        {index + 1} / {cards.length}
      </p>
      <FlipCard key={card.id} front={card.front} back={card.back} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className={nav}>
          <ArrowLeft className="size-4" /> Sebelumnya
        </button>
        <button type="button" disabled={index >= cards.length - 1} onClick={() => go(index + 1)} className={nav}>
          Selanjutnya <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
