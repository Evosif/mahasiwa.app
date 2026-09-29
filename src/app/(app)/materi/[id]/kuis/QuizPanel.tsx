"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, ChevronRight, ListChecks, PenLine, Scale } from "lucide-react";
import { Button, EmptyState, ErrorText } from "@/components/ui";
import { Modal } from "@/components/Modal";
import { Mascot } from "@/components/Mascot";
import { BabIcon } from "@/components/NoteIcons";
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

const label = "mb-2 block text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted";

/** Kotak centang (pilih bab bisa lebih dari satu). */
function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors", on ? "border-primary bg-primary text-on-primary" : "border-line")}>
      {on && <Check className="size-3" strokeWidth={3.5} />}
    </span>
  );
}

/** Pilihan bersegmen satu baris, gayanya sama dengan tab Flashcards (terpilih = abu, bukan oranye). */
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
            value === o.v ? "bg-raised text-ink dark:bg-paper" : "text-muted hover:text-ink",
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
 * Kuis: satu kartu pengaturan (bab, jenis soal, jumlah, tingkat) + daftar kuis sebelumnya.
 * Bab dipilih lewat satu baris ringkas → popup daftar centang di semua ukuran layar
 * (kartu bab 2 kolom di desktop dinilai berantakan, 2026-09-28).
 * HP (<640px): layar penuh tanpa gulir halaman (`.quiz-setup` fixed): kepala ringkas (Kuis · ← Materi),
 * kartu pengaturan, kuis sebelumnya mengisi ruang tengah, tombol Mulai menempel di bawah.
 */
export function QuizPanel({ id, chapters, quizzes }: { id: string; chapters: ChapterItem[]; quizzes: QuizItem[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<number[]>(() => chapters.map((_, i) => i));
  const [type, setType] = useState<QuizType>("pg");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("sedang");
  const [sheet, setSheet] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const all = picked.length === chapters.length;
  const minutes = Math.max(2, Math.round(count * PACE[type]));
  const noChapter = chapters.length > 0 && !picked.length;
  const readCount = chapters.filter((c) => c.read).length;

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

  return (
    <div className="quiz-setup max-sm:fixed max-sm:inset-0 max-sm:z-20 max-sm:flex max-sm:h-dvh max-sm:flex-col max-sm:bg-paper">
      {/* HP: kepala ringkas, dengan ruang untuk tombol menu aplikasi di kiri */}
      <div className="flex shrink-0 items-center gap-2 py-3 pl-[68px] pr-3 sm:hidden">
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">Kuis</h1>
        <Link href={`/materi/${id}`} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-muted">
          <ArrowLeft className="size-4" /> Materi
        </Link>
      </div>

      <div className="space-y-8 max-sm:min-h-0 max-sm:flex-1 max-sm:space-y-6 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-3 max-sm:pb-4">
        <section aria-labelledby="mulai-kuis" className="rounded-3xl border-2 border-line bg-card p-4 sm:p-6">
          <h2 id="mulai-kuis" className="sr-only">Buat kuis baru</h2>
          <div className="space-y-4 sm:space-y-5">
            {chapters.length > 0 && (
              <div>
                <span className={label}>Bab</span>
                <button
                  type="button"
                  onClick={() => setSheet(true)}
                  aria-haspopup="dialog"
                  className={cn(
                    "flex h-14 w-full items-center gap-3 rounded-2xl border-2 bg-card pl-2.5 pr-3.5 text-left transition-colors hover:border-primary/50",
                    noChapter ? "border-danger/60" : "border-line",
                  )}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    <BabIcon className="size-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-sm font-semibold">
                      {all ? "Semua bab" : picked.length ? `${picked.length} dari ${chapters.length} bab` : "Belum ada bab dipilih"}
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                      {all
                        ? `${chapters.length} bab${readCount ? ` · ${readCount} sudah dibaca` : ""}`
                        : picked.length
                          ? picked.map((n) => chapters[n].title).join(" · ")
                          : "Pilih minimal satu bab"}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-primary max-sm:hidden">Ubah</span>
                  <ChevronDown className="size-4 shrink-0 text-muted sm:hidden" />
                </button>
              </div>
            )}

            <div>
              <span className={label}>Jenis soal</span>
              <div role="radiogroup" aria-label="Jenis soal" className="grid grid-cols-3 gap-2 sm:gap-2.5">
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
                        "flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1.5 py-2.5 text-center transition-colors sm:items-start sm:justify-start sm:gap-1 sm:px-4 sm:py-3.5 sm:text-left",
                        on ? "border-primary bg-primary-soft" : "border-line bg-card hover:border-primary/40",
                      )}
                    >
                      <Icon className={cn("size-5 shrink-0 sm:mb-1", on ? "text-primary" : "text-muted")} strokeWidth={1.8} />
                      <span className={cn("text-[13px] font-bold leading-tight sm:text-sm", on && "text-primary")}>
                        <span className="sm:hidden">{SHORT[t.key]}</span>
                        <span className="max-sm:hidden">{t.label}</span>
                      </span>
                      <span className="text-[12.5px] leading-snug text-muted max-sm:hidden">{t.desc}</span>
                    </button>
                  );
                })}
              </div>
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

          <div className="mt-6 flex items-center gap-4 border-t-2 border-line pt-5 max-sm:hidden">
            <Button size="lg" onClick={start} loading={loading} disabled={noChapter}>
              {startLabel}
            </Button>
            <p className="text-[13px] text-muted">{loading ? "AI membaca catatan bab yang kamu pilih." : `±${minutes} menit · lengkap dengan pembahasan`}</p>
          </div>
          <div className="mt-3 empty:hidden max-sm:hidden"><ErrorText>{error}</ErrorText></div>
        </section>

        <section aria-labelledby="kuis-lama">
          <h2 id="kuis-lama" className="mb-3 text-base font-bold max-sm:mb-2 max-sm:text-sm">
            Kuis sebelumnya
          </h2>
          {quizzes.length === 0 ? (
            <>
              <div className="max-sm:hidden">
                <EmptyState pose="raise" title="Belum ada kuis">
                  Menjawab soal membuat materi lebih lama diingat daripada membaca ulang.
                </EmptyState>
              </div>
              {/* HP: versi ringkas agar tetap muat satu layar */}
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-card/50 px-3 py-3 sm:hidden">
                <Mascot pose="raise" size="sm" />
                <p className="text-[13px] leading-snug text-muted">
                  <span className="font-semibold text-ink">Belum ada kuis.</span> Menjawab soal membuat materi lebih lama diingat daripada membaca ulang.
                </p>
              </div>
            </>
          ) : (
            <div className="stagger grid gap-2.5 sm:gap-3 md:grid-cols-2">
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
          )}
        </section>
      </div>

      {/* HP: tombol Mulai menempel di bawah */}
      <div className="shrink-0 space-y-2 bg-paper px-3 pb-5 pt-2 sm:hidden">
        <ErrorText>{error}</ErrorText>
        <Button size="lg" onClick={start} loading={loading} disabled={noChapter} className="w-full">
          {startLabel}
        </Button>
      </div>

      {sheet &&
        createPortal(
          <Modal title="Pilih bab" description="Soal dibuat dari catatan bab yang kamu pilih." onClose={() => setSheet(false)}>
            <div className="mt-4 flex items-center justify-between gap-3 px-1">
              <span className="text-[13px] font-semibold text-muted">
                {picked.length} dari {chapters.length} bab
              </span>
              <button type="button" onClick={toggleAll} className="text-[13px] font-semibold text-primary hover:underline pointer-coarse:min-h-[44px]">
                {all ? "Kosongkan" : "Pilih semua"}
              </button>
            </div>
            <div role="group" aria-label="Bab" className="-mx-1 mt-1 max-h-[min(55dvh,460px)] overflow-y-auto overscroll-contain px-1 py-0.5">
              {chapters.map((c, i) => {
                const on = picked.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(i)}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-raised"
                  >
                    <Tick on={on} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("line-clamp-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere]", !on && "text-muted")}>
                        <span className="font-medium text-muted">Bab {i + 1} · </span>
                        {c.title}
                      </span>
                      {c.read && <span className="block text-[11.5px] font-medium text-success">Sudah dibaca</span>}
                    </span>
                  </button>
                );
              })}
            </div>
            <Button size="lg" onClick={() => setSheet(false)} disabled={!picked.length} className="mt-4 w-full">
              {picked.length ? `Selesai (${all ? "semua bab" : `${picked.length} bab`})` : "Pilih minimal satu bab"}
            </Button>
          </Modal>,
          document.getElementById("app-overlays") ?? document.body,
        )}
    </div>
  );
}
