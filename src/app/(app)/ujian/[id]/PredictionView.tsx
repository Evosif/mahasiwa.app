"use client";

import { useState } from "react";
import { Eye, EyeOff, Lightbulb } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { MathText } from "@/components/MathText";
import { cn } from "@/lib/utils";

export type PredictedItem = { question: string; type: string; options: string[]; answer: string; reason: string; chance: string; topic: string };

/** Daftar soal prediksi; kunci jawaban disembunyikan dulu supaya bisa latihan menjawab sendiri. */
export function PredictionView({ items }: { items: PredictedItem[] }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const allOpen = open.size === items.length;

  function toggle(i: number) {
    const next = new Set(open);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setOpen(next);
  }

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{items.length} Prediksi Soal</h2>
          <p className="mt-0.5 text-sm text-muted">Coba jawab sendiri dulu, baru buka kunci jawabannya.</p>
        </div>
        <Button variant="secondary" className="rounded-2xl" onClick={() => setOpen(allOpen ? new Set() : new Set(items.map((_, i) => i)))}>
          {allOpen ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {allOpen ? "Tutup semua jawaban" : "Buka semua jawaban"}
        </Button>
      </div>

      <ol className="space-y-4">
        {items.map((p, i) => {
          const high = p.chance.toLowerCase().includes("tinggi");
          const shown = open.has(i);
          return (
            <li key={i} className="rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-on-primary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    <Badge tone={high ? "primary" : "sun"}>Peluang {high ? "tinggi" : "sedang"}</Badge>
                    {p.type && <Badge tone="muted" className="capitalize">{p.type}</Badge>}
                    {p.topic && <Badge tone="info">{p.topic}</Badge>}
                  </div>
                  <Markdown className="prose-sm font-medium">{p.question}</Markdown>
                  {p.options.length > 0 && (
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {p.options.map((o, j) => (
                        <li key={j} className="rounded-xl border border-line px-3.5 py-2 text-sm"><MathText text={o} /></li>
                      ))}
                    </ul>
                  )}
                  {p.reason && (
                    <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
                      <Lightbulb className="mt-px size-3.5 shrink-0 text-sun" /> <span><MathText text={p.reason} /></span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    className={cn("mt-4 inline-flex items-center gap-1.5 text-sm font-semibold transition-colors", shown ? "text-muted hover:text-ink" : "text-primary hover:brightness-110")}
                  >
                    {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    {shown ? "Sembunyikan jawaban" : "Lihat kunci jawaban"}
                  </button>
                  {shown && (
                    <div className="mt-3 rounded-2xl bg-raised p-4">
                      <Markdown className="prose-sm">{p.answer}</Markdown>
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
