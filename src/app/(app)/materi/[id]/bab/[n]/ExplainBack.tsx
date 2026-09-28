"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, HelpCircle, Lightbulb, Plus, RotateCcw, X } from "lucide-react";
import { MindMapIcon } from "@/components/NoteIcons";
import { Button, ErrorText, IconChip, Textarea } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { ScoreRing } from "@/components/ScoreRing";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Feedback = { score: number; summary: string; correct: string[]; missing: string[]; wrong: string[]; followUp: string; xp: number };

const MIN_WORDS = 15;

function Points({ title, items, tone, icon }: { title: string; items: string[]; tone: "success" | "sun" | "danger"; icon: React.ReactNode }) {
  if (!items.length) return null;
  const colors = { success: "bg-success-soft text-success", sun: "bg-sun-soft text-sun", danger: "bg-danger-soft text-danger" }[tone];
  return (
    <div>
      <p className="mb-2 text-sm font-bold">{title}</p>
      <ul className="space-y-2">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2.5">
            <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3", colors)}>{icon}</span>
            <Markdown className="min-w-0 flex-1 text-muted [--reading-size:14px] prose-p:my-0">{t}</Markdown>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Di akhir bab: "Jelaskan dengan kata-katamu" (Teknik Feynman). Menjelaskan tanpa melihat catatan memaksa otak
 * mengingat & menyusun ulang (retrieval + self-explanation), lalu AI menunjukkan yang tepat, terlewat, dan keliru.
 */
export function ExplainBack({ id, index, title }: { id: string; index: number; title: string }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Feedback | null>(null);
  const words = text.trim().split(/\s+/).filter(Boolean).length;

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      setResult(await api<Feedback>(`/api/materials/${id}/chapters/${index}/explain`, { json: { text } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memeriksa penjelasan");
    } finally {
      setLoading(false);
    }
  }

  const verdict = !result ? "" : result.score >= 80 ? "Paham betul!" : result.score >= 60 ? "Sudah di jalur yang benar" : "Belum lengkap, yuk ulangi";

  return (
    <section id="jelaskan" aria-labelledby="jelaskan-title" className="no-print mt-12 scroll-mt-24 rounded-3xl border-2 border-line bg-card p-5 shadow-[0_4px_0_var(--line)] sm:p-6">
      <div className="flex items-start gap-3.5">
        <IconChip tone="info">
          <Lightbulb className="size-5" />
        </IconChip>
        <div className="min-w-0">
          <h2 id="jelaskan-title" className="text-lg font-bold leading-snug">
            Jelaskan dengan kata-katamu
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Tutup catatanmu, lalu jelaskan isi bab ini seolah ke teman yang belum paham. Kalau bisa menjelaskan dengan sederhana, berarti kamu
            benar-benar paham (Teknik Feynman). AI akan menunjukkan yang sudah tepat, yang terlewat, dan yang keliru.
          </p>
        </div>
      </div>

      {!result ? (
        <form onSubmit={check} className="mt-5">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={4000}
            aria-label={`Penjelasanmu tentang ${title}`}
            placeholder={`Contoh: Bab "${title}" intinya membahas …, karena …. Contohnya dalam kehidupan sehari-hari …`}
            className="min-h-32 rounded-2xl border-2 bg-paper/60"
            disabled={loading}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className={cn("text-xs tabular-nums", words >= MIN_WORDS ? "text-success" : "text-muted")}>
              {words} kata{words < MIN_WORDS ? ` · minimal ${MIN_WORDS}` : " · siap diperiksa"}
            </span>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              <Link
                href={`/materi/${id}/mindmap?bab=${index + 1}`}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl px-3.5 text-sm font-semibold text-muted transition-colors hover:text-ink max-sm:flex-1 pointer-coarse:h-[46px]"
              >
                <MindMapIcon className="size-4" strokeWidth={1.8} /> Lihat gambaran besarnya
              </Link>
              <Button size="lg" loading={loading} disabled={words < MIN_WORDS} className="max-sm:flex-1">
                {loading ? "Memeriksa…" : "Periksa pemahamanku"}
              </Button>
            </div>
          </div>
          {loading && <p className="mt-3 text-sm text-muted">AI sedang membandingkan penjelasanmu dengan catatan bab (±10–30 detik)…</p>}
          <div className="mt-3">
            <ErrorText>{error}</ErrorText>
          </div>
        </form>
      ) : (
        <div className="fade-up mt-5 space-y-5">
          <div className="flex items-center gap-4 rounded-2xl bg-raised/60 p-4">
            <ScoreRing score={result.score} />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                {verdict}
                {result.xp > 0 && <span className="rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold text-sun">+{result.xp} XP</span>}
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{result.summary}</p>
            </div>
          </div>

          <Points title="Sudah tepat" items={result.correct} tone="success" icon={<Check strokeWidth={3} />} />
          <Points title="Yang terlewat" items={result.missing} tone="sun" icon={<Plus strokeWidth={3} />} />
          <Points title="Perlu diluruskan" items={result.wrong} tone="danger" icon={<X strokeWidth={3} />} />
          {result.wrong.length > 0 && (
            <Link
              href={`/materi/${id}/tutor?tanya=${encodeURIComponent(`Saya keliru memahami bab "${title}". Bagian yang perlu diluruskan:\n- ${result.wrong.join("\n- ")}\n\nJelaskan lagi dengan sederhana beserta contoh nyata dari materinya.`)}`}
              className="-mt-2 inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-line px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-primary/50 hover:text-primary pointer-coarse:h-11"
            >
              Masih bingung? Tanya AI
            </Link>
          )}

          {result.followUp && (
            <div className="flex gap-3 rounded-2xl bg-info-soft p-4">
              <HelpCircle className="mt-0.5 size-5 shrink-0 text-info" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-info">Pertanyaan lanjutan untuk dipikirkan</p>
                <Markdown className="mt-0.5 text-ink [--reading-size:14px] prose-p:my-0">{result.followUp}</Markdown>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => setResult(null)} className="max-sm:flex-1">
              <RotateCcw className="size-4" /> Perbaiki penjelasanku
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                setResult(null);
                setText("");
              }}
              className="btn-3d-line border-2 max-sm:flex-1"
            >
              Mulai dari awal
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
