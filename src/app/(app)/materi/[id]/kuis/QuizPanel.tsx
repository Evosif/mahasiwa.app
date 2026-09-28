"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, ChevronRight, History, ListChecks, PenLine, Scale } from "lucide-react";
import { Button, EmptyState, ErrorText, IconChip } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { BabIcon, KuisIcon } from "@/components/NoteIcons";
import { api } from "@/lib/fetcher";
import { QUIZ_TYPES, quizTypeLabel, type QuizType } from "@/lib/quiz";
import { cn } from "@/lib/utils";

type QuizItem = { id: string; type: string; difficulty: string; chapters: number[]; count: number; best: number | null; attempts: number; date: string };
type ChapterItem = { title: string; read: boolean };

const TYPE_ICON: Record<QuizType, typeof ListChecks> = { pg: ListChecks, bs: Scale, isian: PenLine };
const SHORT: Record<QuizType, string> = { pg: "Pilihan Ganda", bs: "Benar/Salah", isian: "Isian" };
const COUNTS = [5, 10, 15, 20, 30];
const LEVELS = [
  { v: "mudah", label: "Mudah" },
  { v: "sedang", label: "Sedang" },
  { v: "sulit", label: "Sulit" },
];
/** Perkiraan menit per soal (untuk "±N menit"). */
const PACE: Record<QuizType, number> = { pg: 0.6, bs: 0.35, isian: 0.5 };

const label = "mb-2 block text-[12px] font-bold uppercase tracking-[0.06em] text-muted";
const headerPill = "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-muted";

function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-primary bg-primary text-on-primary" : "border-line")}>
      {on && <Check className="size-3" strokeWidth={3.5} />}
    </span>
  );
}

/** Pilihan bersegmen satu baris (seperti Peta/Daftar di Mind Map). */
function Segmented<T extends string | number>({ name, value, options, onChange }: { name: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex rounded-full border-2 border-line bg-card p-1 dark:bg-raised">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            "h-9 flex-1 rounded-full px-2 text-sm font-semibold tabular-nums transition-colors pointer-coarse:h-10",
            value === o.v ? "bg-primary-soft text-primary" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** "Bab 1, 2, 4" atau "Semua bab". */
function chapterLabel(list: number[], total: number) {
  if (!list.length || list.length >= total) return "Semua bab";
  return `Bab ${list.map((n) => n + 1).join(", ")}`;
}

/**
 * Kuis seperti pelajarin.ai: kartu "Mulai Kuis" (bab, jenis soal, jumlah, tingkat) + daftar kuis sebelumnya.
 * HP (<640px): layar penuh tanpa gulir seperti Mind Map (`.quiz-setup` fixed): kepala ringkas (Kuis · Riwayat · ← Materi),
 * kartu pengaturan, tombol Mulai menempel di bawah; bab dipilih lewat bottom sheet, riwayat kuis di sheet "Riwayat".
 * Tablet: halaman biasa, bab lewat sheet. Desktop: kartu bab bercentang. Soal dibuat AI dari catatan bab terpilih.
 */
export function QuizPanel({ id, chapters, quizzes }: { id: string; chapters: ChapterItem[]; quizzes: QuizItem[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<number[]>(() => chapters.map((_, i) => i));
  const [type, setType] = useState<QuizType>("pg");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("sedang");
  const [sheet, setSheet] = useState<"bab" | "riwayat" | null>(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const all = picked.length === chapters.length;
  const minutes = Math.max(2, Math.round(count * PACE[type]));
  const noChapter = chapters.length > 0 && !picked.length;

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [loading]);

  function toggle(i: number) {
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].sort((a, b) => a - b)));
  }
  const toggleAll = () => setPicked(all ? [] : chapters.map((_, i) => i));

  async function start() {
    if (noChapter) return setError("Pilih minimal satu bab.");
    setLoading(true);
    setSeconds(0);
    setError("");
    try {
      const quiz = await api<{ id: string }>(`/api/materials/${id}/quiz`, { json: { count, difficulty, type, chapters: all ? [] : picked } });
      router.push(`/materi/${id}/kuis/${quiz.id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const startLabel = loading ? `Menyusun soal… ${seconds} dtk` : `Mulai Kuis (${count} soal)`;

  const chapterRow = (i: number, compact?: boolean) => {
    const on = picked.includes(i);
    const c = chapters[i];
    return (
      <button
        key={i}
        type="button"
        role="checkbox"
        aria-checked={on}
        onClick={() => toggle(i)}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl border-2 text-left transition-colors",
          compact ? "min-h-[52px] px-2.5 py-2" : "px-3.5 py-3",
          on ? "border-primary/60 bg-primary-soft" : "border-line bg-card hover:border-primary/40",
        )}
      >
        {compact && (
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl text-xs font-bold", on ? "bg-primary text-on-primary" : "bg-raised text-muted")}>{i + 1}</span>
        )}
        <span className="min-w-0 flex-1">
          {!compact && <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Bab {i + 1}</span>}
          <span className="line-clamp-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{c.title}</span>
          {c.read && <span className="block text-[11.5px] font-medium text-success">Sudah dibaca</span>}
        </span>
        <Tick on={on} />
      </button>
    );
  };

  const quizList = (inSheet?: boolean) => (
    <div className={cn("grid gap-3", inSheet ? "mt-4 max-h-[min(60dvh,480px)] overflow-y-auto overscroll-contain p-0.5" : "stagger md:grid-cols-2")}>
      {quizzes.map((q) => {
        const pct = q.best === null ? null : Math.round((q.best / Math.max(1, q.count)) * 100);
        const Icon = TYPE_ICON[q.type as QuizType] ?? ListChecks;
        return (
          <Link key={q.id} href={`/materi/${id}/kuis/${q.id}`} className="lift group flex items-center gap-3 rounded-3xl border-2 border-line bg-card p-3.5 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary sm:size-11">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold group-hover:text-primary">
                {quizTypeLabel(q.type)} · {q.count} soal
              </p>
              <p className="truncate text-[13px] text-muted">
                {chapterLabel(q.chapters, chapters.length)} · <span className="capitalize">{q.difficulty}</span> · {q.date}
              </p>
              <p className={cn("mt-0.5 text-[13px] font-semibold", pct === null ? "text-muted" : pct >= 70 ? "text-success" : "text-primary")}>
                {q.attempts === 0 ? "Belum dikerjakan" : `Terbaik ${q.best}/${q.count} (${pct}%) · ${q.attempts}×`}
              </p>
            </div>
            <ChevronRight className="size-5 shrink-0 text-muted" />
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="quiz-setup max-sm:fixed max-sm:inset-0 max-sm:z-20 max-sm:flex max-sm:h-dvh max-sm:flex-col max-sm:bg-paper">
      {/* HP: kepala ringkas, dengan ruang untuk tombol menu aplikasi di kiri */}
      <div className="flex shrink-0 items-center gap-2 py-3 pl-[68px] pr-3 sm:hidden">
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">Kuis</h1>
        {quizzes.length > 0 && (
          <button type="button" onClick={() => setSheet("riwayat")} aria-haspopup="dialog" className={headerPill}>
            <History className="size-4" /> {quizzes.length}
            <span className="sr-only">kuis sebelumnya</span>
          </button>
        )}
        <Link href={`/materi/${id}`} className={headerPill}>
          <ArrowLeft className="size-4" /> Materi
        </Link>
      </div>

      <div className="mx-auto max-w-3xl space-y-8 max-sm:w-full max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-3 max-sm:pb-16">
        <section aria-labelledby="mulai-kuis" className="rounded-3xl border-2 border-line bg-card p-4 sm:p-6">
          <div className="flex items-center gap-3 max-sm:hidden">
            <IconChip>
              <KuisIcon className="size-5" />
            </IconChip>
            <div>
              <h2 id="mulai-kuis" className="text-lg font-bold">Mulai Kuis</h2>
              <p className="text-sm text-muted">Pilih bab, jenis soal, dan jumlah pertanyaan.</p>
            </div>
          </div>

          <div className="space-y-4 sm:mt-6 sm:space-y-6">
            {chapters.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className={label}>Bab</span>
                  <button type="button" onClick={toggleAll} className="mb-2 text-[13px] font-semibold text-primary hover:underline max-lg:hidden">
                    {all ? "Kosongkan" : "Pilih semua"}
                  </button>
                </div>
                {/* HP & tablet: satu baris ringkas → bottom sheet */}
                <button
                  type="button"
                  onClick={() => setSheet("bab")}
                  aria-haspopup="dialog"
                  className="flex h-14 w-full items-center gap-3 rounded-2xl border-2 border-line bg-card pl-2.5 pr-3 text-left transition-colors hover:border-primary/50 lg:hidden"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-on-primary">
                    <BabIcon className="size-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-sm font-semibold">
                      {all ? "Semua bab" : picked.length ? `${picked.length} dari ${chapters.length} bab` : "Belum ada bab dipilih"}
                    </span>
                    <span className="block truncate text-[12px] text-muted">
                      {all ? `${chapters.length} bab` : picked.length ? picked.map((n) => chapters[n].title).join(" · ") : "Ketuk untuk memilih"}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted" />
                </button>
                {/* Desktop: kartu bab bercentang */}
                <div role="group" aria-label="Bab" className={cn("grid grid-cols-2 gap-2 max-lg:hidden", chapters.length > 8 && "max-h-[360px] overflow-y-auto overscroll-contain p-0.5")}>
                  {chapters.map((_, i) => chapterRow(i))}
                </div>
              </div>
            )}

            <div>
              <span className={label}>Jenis soal</span>
              <div role="radiogroup" aria-label="Jenis soal" className="grid grid-cols-3 gap-2">
                {QUIZ_TYPES.map((t) => {
                  const on = type === t.key;
                  const Icon = TYPE_ICON[t.key];
                  return (
                    <button
                      key={t.key}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setType(t.key)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1.5 py-2.5 text-center transition-colors sm:items-start sm:justify-start sm:gap-2 sm:p-3.5 sm:text-left",
                        on ? "border-primary bg-primary-soft" : "border-line bg-card hover:border-primary/50",
                      )}
                    >
                      <span className="flex w-full items-center justify-center sm:justify-between">
                        <Icon className={cn("size-5", on ? "text-primary" : "text-muted")} strokeWidth={1.8} />
                        <span className="max-sm:hidden"><Tick on={on} /></span>
                      </span>
                      <span className={cn("text-[13px] font-bold leading-tight sm:text-sm", on && "max-sm:text-primary")}>
                        <span className="sm:hidden">{SHORT[t.key]}</span>
                        <span className="max-sm:hidden">{t.label}</span>
                      </span>
                      <span className="text-[13px] leading-snug text-muted max-sm:hidden">{t.desc}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[12.5px] text-muted sm:hidden">{QUIZ_TYPES.find((t) => t.key === type)?.desc}.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:gap-5">
              <div>
                <span className={label}>Jumlah soal</span>
                <Segmented name="Jumlah soal" value={count} onChange={setCount} options={COUNTS.map((n) => ({ v: n, label: String(n) }))} />
              </div>
              <div>
                <span className={label}>Tingkat</span>
                <Segmented name="Tingkat" value={difficulty} onChange={setDifficulty} options={LEVELS} />
              </div>
            </div>
          </div>

          <div className="mt-7 flex items-center gap-4 max-sm:hidden">
            <Button size="lg" onClick={start} loading={loading} disabled={noChapter}>
              {startLabel}
            </Button>
            <p className="text-[13px] text-muted">{loading ? "AI membaca catatan bab yang kamu pilih." : `±${minutes} menit · lengkap dengan pembahasan`}</p>
          </div>
          <div className="mt-3 empty:hidden"><ErrorText>{error}</ErrorText></div>
        </section>

        <section aria-labelledby="kuis-lama" className="max-sm:hidden">
          <h2 id="kuis-lama" className="mb-3 text-base font-bold">Kuis sebelumnya</h2>
          {quizzes.length === 0 ? (
            <EmptyState pose="raise" title="Belum ada kuis">
              Menjawab soal membuat materi lebih lama diingat daripada membaca ulang.
            </EmptyState>
          ) : (
            quizList()
          )}
        </section>
      </div>

      {/* HP: tombol Mulai menempel di bawah (pil timer dinaikkan di atasnya, lihat .quiz-setup di globals.css) */}
      <div className="shrink-0 border-t-2 border-line bg-paper px-3 pb-4 pt-3 sm:hidden">
        <Button size="lg" onClick={start} loading={loading} disabled={noChapter} className="w-full">
          {startLabel}
        </Button>
      </div>

      {sheet === "bab" &&
        createPortal(
          <Modal title="Pilih bab" description="Soal dibuat dari catatan bab yang kamu pilih." onClose={() => setSheet(null)}>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold text-muted">
                {picked.length} dari {chapters.length} bab
              </span>
              <button type="button" onClick={toggleAll} className="text-[13px] font-semibold text-primary pointer-coarse:min-h-[44px]">
                {all ? "Kosongkan" : "Pilih semua"}
              </button>
            </div>
            <div role="group" aria-label="Bab" className="-mx-1 mt-2 max-h-[min(55dvh,460px)] space-y-1.5 overflow-y-auto overscroll-contain px-1 py-0.5">
              {chapters.map((_, i) => chapterRow(i, true))}
            </div>
            <Button size="lg" onClick={() => setSheet(null)} disabled={!picked.length} className="mt-5 w-full">
              {picked.length ? `Selesai (${all ? "semua bab" : `${picked.length} bab`})` : "Pilih minimal satu bab"}
            </Button>
          </Modal>,
          document.getElementById("app-overlays") ?? document.body,
        )}
      {sheet === "riwayat" &&
        createPortal(
          <Modal title="Kuis sebelumnya" description="Kerjakan lagi untuk memperbaiki nilai." onClose={() => setSheet(null)}>
            {quizList(true)}
          </Modal>,
          document.getElementById("app-overlays") ?? document.body,
        )}
    </div>
  );
}
