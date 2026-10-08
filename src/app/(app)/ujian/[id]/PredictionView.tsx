"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Lightbulb } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { MathText } from "@/components/MathText";
import { cn } from "@/lib/utils";

export type PredictedItem = { question: string; type: string; options: string[]; answer: string; reason: string; chance: string; topic: string };

/** Daftar soal prediksi; kunci jawaban disembunyikan dulu supaya bisa latihan menjawab sendiri. */
export function PredictionView({ items }: { items: PredictedItem[] }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const allOpen = items.length > 0 && open.size === items.length;

  function toggle(i: number) {
    const next = new Set(open);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setOpen(next);
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold sm:text-xl">{items.length} Prediksi Soal</h2>
          <p className="mt-0.5 text-xs text-muted sm:text-sm">Coba jawab sendiri dulu, baru buka kunci jawabannya.</p>
        </div>
        <Button
          variant="secondary"
          className="w-full rounded-2xl sm:w-auto"
          onClick={() => setOpen(allOpen ? new Set() : new Set(items.map((_, i) => i)))}
        >
          {allOpen ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {allOpen ? "Tutup semua jawaban" : "Buka semua jawaban"}
        </Button>
      </div>

      <ol className="stagger space-y-3.5">
        {items.map((p, i) => {
          const high = p.chance.toLowerCase().includes("tinggi");
          const shown = open.has(i);
          return (
            <li key={i} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {p.chance && <Badge tone={high ? "primary" : "sun"}>Peluang {high ? "tinggi" : "sedang"}</Badge>}
                    {p.topic && <Badge tone="muted">{p.topic}</Badge>}
                    {/* bentuk soal hanya ditulis bila opsinya tidak terlihat (esai/hitungan) */}
                    {p.type && p.options.length === 0 && <Badge tone="muted" className="capitalize">{p.type}</Badge>}
                  </div>
                  <Markdown className="prose-sm mt-2 font-medium">{p.question}</Markdown>
                  {p.options.length > 0 && (
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {p.options.map((o, j) => (
                        <li key={j} className="rounded-xl bg-raised px-3 py-2 text-[13px] leading-snug">
                          <MathText text={o} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.reason && (
                    <p className="mt-2.5 flex items-start gap-1.5 text-xs text-muted">
                      <Lightbulb className="mt-px size-3.5 shrink-0 text-sun" /> <span><MathText text={p.reason} /></span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    className={cn(
                      "mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors",
                      shown ? "text-muted hover:text-ink" : "text-primary hover:brightness-110",
                    )}
                  >
                    {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {shown ? "Sembunyikan jawaban" : "Lihat kunci jawaban"}
                  </button>
                  {shown && (
                    <div className="mt-2.5 rounded-2xl bg-raised p-3.5 sm:p-4">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                        <KeyRound className="size-3.5 text-success" /> Kunci jawaban
                      </p>
                      <Markdown className="prose-sm mt-1.5">{p.answer}</Markdown>
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
