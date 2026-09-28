"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Compass, KeyRound, Lightbulb, ListChecks, PenLine, Plus, RotateCcw, Sparkles, Target } from "lucide-react";
import { Button, EmptyState, ErrorText, Textarea } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { InlineMarkdown, Markdown } from "@/components/Markdown";
import { Mascot } from "@/components/Mascot";
import { BabIcon } from "@/components/NoteIcons";
import { ScoreRing } from "@/components/ScoreRing";
import { ReportButton } from "@/components/ReportButton";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export type Attempt = { answer: string; score: number; summary: string; covered: string[]; missing: string[]; tip: string };
export type Prediction = {
  question: string;
  /** Tingkat berpikir (Bloom): memahami, menerapkan, menganalisis, mengevaluasi, menghitung. */
  level: string;
  likelihood: "tinggi" | "sedang";
  reason: string;
  hint: string;
  points: string[];
  outline: string;
  answer: string;
  chapter: { n: number; title: string } | null;
  attempt: Attempt | null;
};
type Grade = Attempt & { xp: number };

const LEVELS: Record<string, { label: string; tone: string; minutes: number }> = {
  memahami: { label: "Memahami", tone: "bg-info-soft text-info", minutes: 5 },
  menerapkan: { label: "Menerapkan", tone: "bg-success-soft text-success", minutes: 8 },
  menganalisis: { label: "Menganalisis", tone: "bg-primary-soft text-primary", minutes: 10 },
  mengevaluasi: { label: "Mengevaluasi", tone: "bg-sun-soft text-sun", minutes: 10 },
  menghitung: { label: "Menghitung", tone: "bg-success-soft text-success", minutes: 12 },
};
const levelOf = (l: string) => LEVELS[l] ?? { label: l || "Esai", tone: "bg-raised text-muted", minutes: 8 };
const grade = (s: number) => (s >= 85 ? "Setara nilai A" : s >= 70 ? "Setara nilai B" : s >= 55 ? "Setara nilai C" : "Belum lulus, yuk perbaiki");
const scoreTone = (s: number) => (s >= 80 ? "bg-success-soft text-success" : s >= 60 ? "bg-sun-soft text-sun" : "bg-danger-soft text-danger");
const reading = "[--reading-size:15px] prose-p:my-0 prose-p:leading-relaxed";
const MIN_WORDS = 10;

/** Tombol kecil bergaris (petunjuk, kerangka, kunci). */
const chip = (on: boolean) =>
  cn(
    "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-[13px] font-semibold transition-colors pointer-coarse:h-11 [&_svg]:size-4",
    on ? "border-primary/50 bg-primary-soft text-primary" : "border-line text-ink hover:border-primary/50",
  );

function List({ items, icon, tone }: { items: string[]; icon: React.ReactNode; tone: string }) {
  return (
    <ul className="space-y-2">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2.5">
          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3", tone)}>{icon}</span>
          <Markdown className={cn("min-w-0 flex-1 text-ink", reading)}>{t}</Markdown>
        </li>
      ))}
    </ul>
  );
}

/** Kunci: poin rubrik + contoh jawaban bernilai A (dibuat AI saat pertama dibuka). */
function AnswerKey({ p, answer, loading, error, onRetry }: { p: Prediction; answer: string; loading: boolean; error: string; onRetry: () => void }) {
  return (
    <div className="space-y-4 rounded-2xl bg-raised/60 p-4">
      {p.points.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-muted">
            <ListChecks className="size-3.5" /> Poin yang dicari dosen
          </p>
          <List items={p.points} icon={<Check strokeWidth={3} />} tone="bg-card text-muted" />
        </div>
      )}
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-muted">
          <KeyRound className="size-3.5" /> Contoh jawaban bernilai A
        </p>
        {answer ? (
          <Markdown className="text-ink [--reading-size:15px]">{answer}</Markdown>
        ) : loading ? (
          <div className="space-y-2" aria-live="polite">
            <p className="text-sm text-muted">Dosen AI sedang menulis contoh jawaban…</p>
            {[95, 88, 70].map((w, i) => (
              <span key={i} className="block h-3.5 animate-pulse rounded-full bg-card" style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-danger">
            {error}{" "}
            <button type="button" onClick={onRetry} className="font-bold underline underline-offset-2">
              Coba lagi
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** Satu soal: jawab sendiri (dengan bantuan bertahap) → dinilai AI → lihat kunci. */
function QuestionCard({ id, index, p, onGraded }: { id: string; index: number; p: Prediction; onGraded: (score: number) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(p.attempt?.answer ?? "");
  const [result, setResult] = useState<Attempt | null>(p.attempt);
  const [editing, setEditing] = useState(!p.attempt);
  const [showHint, setShowHint] = useState(false);
  const [showOutline, setShowOutline] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [xp, setXp] = useState(0);
  const [answer, setAnswer] = useState(p.answer);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const level = levelOf(p.level);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const panel = `soal-${index}-kerja`;

  async function loadAnswer() {
    setAnswerLoading(true);
    setAnswerError("");
    try {
      setAnswer((await api<{ answer: string }>(`/api/materials/${id}/predictions/${index}/answer`, { method: "POST" })).answer);
    } catch (err) {
      setAnswerError(err instanceof Error ? err.message : "Gagal memuat contoh jawaban");
    } finally {
      setAnswerLoading(false);
    }
  }

  function toggleKey() {
    const next = !showKey;
    setShowKey(next);
    if (next && !answer && !answerLoading) loadAnswer();
  }

  const key = <AnswerKey p={p} answer={answer} loading={answerLoading} error={answerError} onRetry={loadAnswer} />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const g = await api<Grade>(`/api/materials/${id}/predictions/${index}/check`, { json: { answer: text } });
      setResult({ ...g, answer: text });
      setXp(g.xp);
      setEditing(false);
      onGraded(g.score);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menilai jawaban");
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="rounded-3xl border-2 border-line bg-card">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-xs font-bold text-muted">Soal {index + 1}</span>
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", level.tone)}>{level.label}</span>
          {p.likelihood === "tinggi" && <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger">Peluang tinggi</span>}
          <span className="text-xs text-muted">± {level.minutes} mnt</span>
          {result && <span className={cn("ml-auto rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums", scoreTone(result.score))}>Nilai {result.score}</span>}
        </div>

        <Markdown className="mt-2.5 font-semibold text-ink [--reading-size:16px] prose-p:my-0 prose-p:leading-relaxed">{p.question}</Markdown>
        {p.reason && (
          <p className="mt-2 flex gap-1.5 text-[13px] leading-snug text-muted">
            <Target className="mt-px size-3.5 shrink-0 text-sun" /> <span><InlineMarkdown>{p.reason}</InlineMarkdown></span>
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="lg" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={panel} className="max-sm:flex-1">
            <PenLine className="size-4" />
            {result ? "Lihat hasil & perbaiki" : "Jawab soal ini"}
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </Button>
          {p.chapter && (
            <Link
              href={`/materi/${id}/bab/${p.chapter.n}`}
              className="inline-flex h-11 min-w-0 items-center gap-1.5 rounded-2xl px-3 text-[13px] font-semibold text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:h-[46px]"
              title={p.chapter.title}
            >
              <BabIcon className="size-4 shrink-0" strokeWidth={1.8} /> Pelajari Bab {p.chapter.n}
            </Link>
          )}
          <ReportButton materialId={id} kind="soal" refIndex={index} className="sm:ml-auto" />
        </div>
      </div>

      {open && (
        <div id={panel} className="fade-up space-y-4 border-t-2 border-line p-4 sm:p-5">
          {editing ? (
            <form onSubmit={submit} className="space-y-3">
              {/* Bantuan bertahap: petunjuk arah → kerangka → (terakhir) kunci */}
              {(p.hint || p.outline) && (
                <div className="flex flex-wrap gap-2">
                  {p.hint && (
                    <button type="button" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint} className={chip(showHint)}>
                      <Lightbulb /> Petunjuk
                    </button>
                  )}
                  {p.outline && (
                    <button type="button" onClick={() => setShowOutline((v) => !v)} aria-expanded={showOutline} className={chip(showOutline)}>
                      <Compass /> Kerangka jawaban
                    </button>
                  )}
                </div>
              )}
              {showHint && p.hint && <p className="fade-up rounded-2xl bg-sun-soft px-4 py-3 text-sm leading-relaxed text-ink"><InlineMarkdown>{p.hint}</InlineMarkdown></p>}
              {showOutline && p.outline && (
                <ol className="fade-up flex flex-wrap items-center gap-1.5 rounded-2xl bg-info-soft px-4 py-3 text-sm text-ink">
                  {p.outline.split(/\s*(?:→|->)\s*/).filter(Boolean).map((step, i, all) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <span className="font-semibold">
                        {i + 1}. <InlineMarkdown>{step}</InlineMarkdown>
                      </span>
                      {i < all.length - 1 && <span className="text-info">→</span>}
                    </li>
                  ))}
                </ol>
              )}

              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                maxLength={8000}
                disabled={loading}
                aria-label={`Jawaban soal ${index + 1}`}
                placeholder="Tulis jawabanmu tanpa membuka catatan. Poin-poin juga boleh."
                className="min-h-36 rounded-2xl border-2 bg-paper/60"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={cn("text-xs tabular-nums", words >= MIN_WORDS ? "text-success" : "text-muted")}>
                  {words} kata{words < MIN_WORDS ? ` · minimal ${MIN_WORDS}` : ""}
                </span>
                <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
                  <button
                    type="button"
                    onClick={toggleKey}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl px-3.5 text-sm font-semibold text-muted transition-colors hover:text-ink max-sm:flex-1 pointer-coarse:h-[46px]"
                  >
                    <KeyRound className="size-4" /> {showKey ? "Tutup kunci" : "Lihat kunci"}
                  </button>
                  {result && (
                    <Button type="button" variant="secondary" size="lg" onClick={() => setEditing(false)} className="btn-3d-line border-2 max-sm:flex-1">
                      Batal
                    </Button>
                  )}
                  <Button size="lg" loading={loading} disabled={words < MIN_WORDS} className="max-sm:flex-1">
                    {loading ? "Menilai…" : "Nilai jawabanku"}
                  </Button>
                </div>
              </div>
              {loading && <p className="text-sm text-muted">Dosen AI sedang membaca jawabanmu dan mencocokkan dengan rubrik (±10–30 detik)…</p>}
              <ErrorText>{error}</ErrorText>
              {showKey && (
                <div className="fade-up space-y-2">
                  {!result && <p className="text-xs text-muted">Lebih melekat kalau kamu mencoba menjawab dulu, lalu bandingkan.</p>}
                  {key}
                </div>
              )}
            </form>
          ) : (
            result && (
              <div className="space-y-4">
                <div className="flex items-center gap-4 rounded-2xl bg-raised/60 p-4">
                  <ScoreRing score={result.score} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {grade(result.score)}
                      {xp > 0 && <span className="rounded-full bg-sun-soft px-2 py-0.5 text-xs font-bold text-sun">+{xp} XP</span>}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{result.summary}</p>
                  </div>
                </div>

                {result.covered.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-bold">Sudah kamu bahas</p>
                    <List items={result.covered} icon={<Check strokeWidth={3} />} tone="bg-success-soft text-success" />
                  </div>
                )}
                {result.missing.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-bold">Belum dibahas / perlu diperbaiki</p>
                    <List items={result.missing} icon={<Plus strokeWidth={3} />} tone="bg-sun-soft text-sun" />
                  </div>
                )}
                {result.tip && (
                  <div className="flex gap-3 rounded-2xl bg-info-soft p-4">
                    <Sparkles className="mt-0.5 size-5 shrink-0 text-info" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-info">Saran dosen supaya nilaimu naik</p>
                      <Markdown className={cn("mt-0.5 text-ink", reading)}>{result.tip}</Markdown>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button size="lg" onClick={() => setEditing(true)} className="max-sm:flex-1">
                    <RotateCcw className="size-4" /> Perbaiki jawaban
                  </Button>
                  <button type="button" onClick={toggleKey} aria-expanded={showKey} className={cn(chip(showKey), "h-11 rounded-2xl max-sm:flex-1 max-sm:justify-center pointer-coarse:h-[46px]")}>
                    <KeyRound /> {showKey ? "Tutup kunci" : "Bandingkan dengan kunci"}
                  </button>
                </div>
                {showKey && <div className="fade-up">{key}</div>}
              </div>
            )
          )}
        </div>
      )}
    </article>
  );
}

/** Menunggu soal dibuat: hitungan detik + kerangka kartu soal, supaya jelas prosesnya berjalan. */
function Generating() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const step = sec < 6 ? "Membaca catatan tiap bab…" : sec < 14 ? "Menyusun soal dari bab-bab penting…" : sec < 25 ? "Menulis petunjuk, kerangka, dan rubrik…" : "Hampir selesai, merapikan soal…";
  return (
    <div className="space-y-3" aria-live="polite">
      <div className="flex items-center gap-3 rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
        <Mascot pose="write" size="sm" className="-my-2" />
        <p className="min-w-0 flex-1 text-sm font-semibold">{step}</p>
        <span className="shrink-0 text-xs tabular-nums text-muted">{sec} dtk</span>
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5" style={{ opacity: 1 - i * 0.25 }}>
          <div className="flex gap-2">
            <span className="h-5 w-14 animate-pulse rounded-full bg-raised" />
            <span className="h-5 w-24 animate-pulse rounded-full bg-raised" />
          </div>
          <span className="mt-3 block h-4 w-11/12 animate-pulse rounded-full bg-raised" />
          <span className="mt-2 block h-4 w-2/3 animate-pulse rounded-full bg-raised" />
        </div>
      ))}
    </div>
  );
}

/**
 * Prediksi Soal materi sebagai latihan ujian (bukan membaca kunci): jawab sendiri dengan bantuan bertahap
 * (petunjuk → kerangka → kunci), dinilai AI dengan rubrik, lalu perkuat bab yang lemah.
 */
export function PredictionPanel({ id, predictions }: { id: string; predictions: Prediction[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [scores, setScores] = useState<Record<number, number>>(() =>
    Object.fromEntries(predictions.flatMap((p, i) => (p.attempt ? [[i, p.attempt.score]] : []))),
  );
  const done = Object.keys(scores).length;
  const avg = done ? Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / done) : 0;

  async function generate() {
    setAsking(false);
    setLoading(true);
    setError("");
    try {
      await api(`/api/materials/${id}/predictions`, { method: "POST" });
      setScores({});
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const busy = <Generating />;

  if (!predictions.length) {
    return (
      <div className="space-y-4">
        {loading ? (
          busy
        ) : (
          <EmptyState pose="fight" title="Belum ada prediksi soal">
            <p>AI menyusun 8 soal esai yang paling mungkin keluar, lalu kamu berlatih menjawab dan dinilai seperti ujian sungguhan.</p>
            <Button size="lg" onClick={generate} className="mt-5">
              <Sparkles className="size-4" /> Buat prediksi soal
            </Button>
          </EmptyState>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Metode singkat + progres */}
      <div className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["Jawab sendiri", "tanpa membuka catatan; pakai petunjuk kalau buntu."],
            ["Nilai jawabanmu", "lihat poin yang sudah dan belum kena."],
            ["Perkuat bab lemah", "lalu jawab ulang besok."],
          ].map(([title, desc], i) => (
            <li key={title} className="flex gap-2.5 text-sm leading-snug">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
              <span className="text-muted">
                <b className="text-ink">{title}</b> {desc}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-line pt-4">
          <p className="text-sm text-muted">
            <b className="text-ink">{done}</b>/{predictions.length} dijawab
            {done > 0 && (
              <>
                {" "}
                · rata-rata <b className="text-ink">{avg}</b>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => (done ? setAsking(true) : generate())}
            disabled={loading}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted transition-colors hover:text-primary disabled:opacity-60 pointer-coarse:h-11"
          >
            <RotateCcw className={cn("size-4", loading && "animate-spin")} /> {loading ? "Menyusun…" : "Buat ulang soal"}
          </button>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      {loading && busy}

      <ol className={cn("stagger space-y-3", loading && "hidden")}>
        {predictions.map((p, i) => (
          <li key={`${i}-${p.question.slice(0, 20)}`}>
            <QuestionCard id={id} index={i} p={p} onGraded={(s) => setScores((x) => ({ ...x, [i]: s }))} />
          </li>
        ))}
      </ol>

      <ConfirmDialog
        open={asking}
        tone="primary"
        title="Buat ulang prediksi soal?"
        message="Soal baru akan menggantikan soal dan jawaban latihanmu saat ini."
        confirmLabel="Buat ulang"
        onConfirm={generate}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}
