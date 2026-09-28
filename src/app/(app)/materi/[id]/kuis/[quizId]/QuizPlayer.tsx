"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, List, MessageCircleQuestion, RotateCw, X, XCircle } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { Mascot } from "@/components/Mascot";
import { ScoreRing } from "@/components/ScoreRing";
import { api } from "@/lib/fetcher";
import { blankMatches } from "@/lib/quiz";
import { cn } from "@/lib/utils";

export type Q = { question: string; options: string[]; answerIndex: number; answer?: string; accepted?: string[]; chapter?: number; explanation: string };
type Answer = number | string | null;

const isBlank = (q: Q) => !!q.answer;
const isRight = (q: Q, a: Answer) => (isBlank(q) ? typeof a === "string" && blankMatches(a, q.answer!, q.accepted) : a === q.answerIndex);
const letter = (q: Q, i: number) => (q.options.length === 2 ? "" : `${String.fromCharCode(65 + i)}. `);

/** Jawaban dalam bentuk teks (untuk pesan ke AI tutor). */
function answerText(q: Q, a: Answer) {
  if (a === null || a === "") return "(tidak dijawab)";
  return typeof a === "string" ? a : `${letter(q, a)}${q.options[a]}`;
}
const keyText = (q: Q) => (isBlank(q) ? q.answer! : `${letter(q, q.answerIndex)}${q.options[q.answerIndex]}`);

/** Pertanyaan untuk AI tutor dari satu soal yang dijawab salah. */
function askAbout(q: Q, mine: Answer) {
  return `Saya masih bingung dengan soal kuis ini:\n"${q.question}"\nJawaban saya: ${answerText(q, mine)}\nJawaban benar: ${keyText(q)}\n\nJelaskan dengan sederhana kenapa jawaban yang benar itu tepat dan di mana letak kekeliruan saya.`;
}

/** Kalimat isian: bagian "____" tampil sebagai garis kosong (atau jawaban setelah diperiksa). */
function BlankSentence({ text, fill, right }: { text: string; fill?: string; right?: boolean }) {
  const parts = text.split(/_{2,}/);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && (
            <span
              className={cn(
                "mx-1 inline-block min-w-[4.5em] border-b-2 px-1 text-center",
                fill ? (right ? "border-success text-success" : "border-danger text-danger") : "border-primary",
              )}
            >
              {fill ?? " "}
            </span>
          )}
        </span>
      ))}
    </>
  );
}

const soft = "inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-ink transition-colors hover:border-primary/50 hover:text-primary pointer-coarse:h-11";

/**
 * Mengerjakan kuis dengan umpan balik langsung (lebih membantu belajar daripada menunggu akhir): pilih/ketik jawaban →
 * "Periksa" → benar/salah + pembahasan + tautan ke bab asal + "Tanya AI". Di akhir: nilai, hasil per bab, dan
 * "Ulangi yang salah" (latihan ulang tanpa dicatat). Keyboard: 1–4 / A–D pilih, B/S benar-salah, Enter periksa/lanjut.
 */
export function QuizPlayer({
  id,
  questions,
  listHref,
  tutorHref,
  chapterHref,
  chapterTitles = [],
}: {
  id: string;
  questions: Q[];
  listHref: string;
  tutorHref?: string;
  chapterHref?: string;
  chapterTitles?: string[];
}) {
  const [answers, setAnswers] = useState<Answer[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState<boolean[]>(() => questions.map(() => false));
  const [pool, setPool] = useState<number[]>(() => questions.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [practice, setPractice] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; xp: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLDivElement>(null);

  const qi = pool[pos];
  const q = questions[qi];
  const done = pool.filter((i) => checked[i]).length;
  const right = pool.filter((i) => checked[i] && isRight(questions[i], answers[i])).length;
  const allDone = done === pool.length;

  function choose(a: Answer) {
    if (checked[qi]) return;
    setAnswers((prev) => prev.map((v, k) => (k === qi ? a : v)));
  }
  function check() {
    const a = answers[qi];
    if (a === null || (typeof a === "string" && !a.trim())) return;
    setChecked((prev) => prev.map((v, k) => (k === qi ? true : v)));
  }
  function go(to: number) {
    setPos(Math.min(Math.max(to, 0), pool.length - 1));
  }

  async function finish() {
    if (practice) {
      setResult({ score: right, total: pool.length, xp: 0 });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await api(`/api/quiz/${id}/attempt`, { json: { answers } }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function restart(only?: number[]) {
    const set = only ?? questions.map((_, i) => i);
    setAnswers((prev) => prev.map((v, k) => (set.includes(k) ? null : v)));
    setChecked((prev) => prev.map((v, k) => (set.includes(k) ? false : v)));
    setPool(set);
    setPos(0);
    setPractice(!!only);
    setResult(null);
    window.scrollTo({ top: 0 });
  }

  // HP: isi soal digeser di dalam layar penuh; soal baru mulai dari atas, pembahasan digeser agar terlihat
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [qi]);
  useEffect(() => {
    if (checked[qi]) feedback.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [checked, qi]);

  // Fokus ke kolom isian saat pindah soal
  useEffect(() => {
    if (!result && q && isBlank(q) && !checked[qi]) input.current?.focus({ preventScroll: true });
  }, [qi, result, q, checked]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (result || !q || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable=true]");
    const el = (e.target as HTMLElement).closest("button, a");
    if (e.key === "Enter" && (!el || el.hasAttribute("data-option"))) {
      e.preventDefault();
      if (!checked[qi]) check();
      else if (pos < pool.length - 1) go(pos + 1);
      return;
    }
    if (typing || isBlank(q) || checked[qi]) return;
    const k = e.key.toLowerCase();
    if (q.options.length === 2) {
      if (k === "b" || k === "1") choose(0);
      if (k === "s" || k === "2") choose(1);
      return;
    }
    const n = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
    if (n >= 0 && n < q.options.length) choose(n);
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const chapterLink = (c?: number) =>
    chapterHref && typeof c === "number" && chapterTitles[c] ? (
      <Link href={`${chapterHref}/${c + 1}`} className={soft}>
        <BookOpen className="size-4" /> Baca Bab {c + 1}
      </Link>
    ) : null;

  /* ---------------- Hasil ---------------- */
  if (result) {
    const pct = Math.round((result.score / Math.max(1, result.total)) * 100);
    const wrong = pool.filter((i) => !isRight(questions[i], answers[i]));
    const byChapter = new Map<number, { ok: number; all: number }>();
    for (const i of pool) {
      const c = questions[i].chapter;
      if (typeof c !== "number" || !chapterTitles[c]) continue;
      const row = byChapter.get(c) ?? { ok: 0, all: 0 };
      row.all++;
      if (isRight(questions[i], answers[i])) row.ok++;
      byChapter.set(c, row);
    }
    const rows = [...byChapter.entries()].sort((a, b) => a[0] - b[0]);
    const mascot = (className: string) => (
      <Mascot pose={pct >= 80 ? "proud" : pct >= 60 ? "clap" : "read"} className={className} />
    );

    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Maskot ikut merayakan (≥ 80 berkacak pinggang dengan medali, ≥ 60 bertepuk tangan) atau mengajak
            membaca lagi (< 60); HP di atas kartu, desktop di kanan kartu */}
        {mascot("mx-auto -mb-2 sm:hidden")}
        <section className="pop-in rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-5">
            <ScoreRing score={pct} size={84} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">
                {practice ? "Latihan ulang selesai" : "Kuis selesai"}: {result.score}/{result.total} benar
              </p>
              <p className="text-sm text-muted">
                {pct >= 80 ? "Mantap, pemahamanmu sudah kuat." : pct >= 60 ? "Bagus! Pelajari lagi soal yang masih salah." : "Tidak apa-apa. Baca pembahasannya, lalu ulangi soal yang salah."}
                {result.xp > 0 && <span className="font-semibold text-primary"> +{result.xp} XP</span>}
              </p>
            </div>
            {mascot("-my-3 max-sm:hidden")}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {wrong.length > 0 && (
              <Button onClick={() => restart(wrong)}>
                <RotateCw className="size-4" /> Ulangi yang salah ({wrong.length})
              </Button>
            )}
            <Button variant="secondary" onClick={() => restart()}>
              <RotateCw className="size-4" /> Ulangi semua
            </Button>
            <Link href={listHref} className={cn(soft, "h-auto rounded-xl px-5 py-2.5 text-sm pointer-coarse:min-h-[44px]")}>
              <List className="size-4" /> Kuis lain
            </Link>
          </div>
        </section>

        {rows.length > 1 && (
          <section className="rounded-3xl border-2 border-line bg-card p-5">
            <h2 className="font-bold">Hasil per bab</h2>
            <ul className="mt-3 space-y-3">
              {rows.map(([c, r]) => {
                const p = Math.round((r.ok / r.all) * 100);
                return (
                  <li key={c} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate font-semibold">
                          Bab {c + 1}: {chapterTitles[c]}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted">
                          {r.ok}/{r.all}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised">
                        <div className={cn("bar-grow h-full rounded-full", p >= 70 ? "bg-success" : p >= 50 ? "bg-sun" : "bg-danger")} style={{ width: `${Math.max(p, 4)}%` }} />
                      </div>
                    </div>
                    {p < 70 && chapterHref && (
                      <Link href={`${chapterHref}/${c + 1}`} className="shrink-0 text-[13px] font-semibold text-primary hover:underline">
                        Baca ulang
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <h2 className="pt-2 font-bold">Pembahasan</h2>
        {pool.map((i, n) => {
          const item = questions[i];
          const ok = isRight(item, answers[i]);
          return (
            <article key={i} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
              <p className="flex gap-2 font-semibold">
                {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-danger" />}
                <span>
                  {n + 1}. {isBlank(item) ? <BlankSentence text={item.question} /> : item.question}
                </span>
              </p>
              {isBlank(item) ? (
                <p className="mt-3 text-sm">
                  Jawabanmu: <span className={cn("font-semibold", ok ? "text-success" : "text-danger")}>{answerText(item, answers[i])}</span>
                  {!ok && (
                    <>
                      {" "}· Kunci: <span className="font-semibold text-success">{item.answer}</span>
                    </>
                  )}
                </p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {item.options.map((o, j) => (
                    <li
                      key={j}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-sm",
                        j === item.answerIndex ? "border-success/50 bg-success-soft" : j === answers[i] ? "border-danger/40 bg-danger-soft" : "border-line",
                      )}
                    >
                      {letter(item, j)}
                      {o}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 rounded-xl bg-paper p-3 text-sm leading-relaxed">
                <span className="font-semibold">Pembahasan: </span>
                {item.explanation}
              </p>
              {!ok && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {chapterLink(item.chapter)}
                  {tutorHref && (
                    <Link href={`${tutorHref}?tanya=${encodeURIComponent(askAbout(item, answers[i]))}`} className={soft}>
                      <MessageCircleQuestion className="size-4" /> Masih bingung? Tanya AI
                    </Link>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  /* ---------------- Mengerjakan ---------------- */
  const a = answers[qi];
  const isChecked = checked[qi];
  const ok = isChecked && isRight(q, a);
  const bs = !isBlank(q) && q.options.length === 2;
  const firstOpen = pool.findIndex((i) => !checked[i]);
  const empty = a === null || (typeof a === "string" && !a.trim());

  return (
    // HP (<640px): layar penuh tanpa gulir halaman seperti Mind Map; hanya isi soal yang bisa digeser bila panjang,
    // tombol aksi menempel di bawah (ruang kanan untuk pil timer).
    <div className="quiz-play mx-auto max-w-2xl max-sm:fixed max-sm:inset-0 max-sm:z-20 max-sm:flex max-sm:h-dvh max-sm:max-w-none max-sm:flex-col max-sm:bg-paper">
      <div className="flex shrink-0 items-center gap-2 pb-2 pl-[68px] pr-3 pt-3 sm:hidden">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[17px] font-bold tabular-nums">
            Soal {pos + 1} <span className="font-semibold text-muted">/ {pool.length}</span>
          </p>
          <p className="text-[12px] font-semibold tabular-nums text-muted">
            <span className="text-success">{right} benar</span> · {done - right} salah
          </p>
        </div>
        <Link href={listHref} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3.5 text-[13px] font-semibold text-muted">
          <X className="size-4" /> Keluar
        </Link>
      </div>

      {/* HP: bilah bersegmen (satu segmen per soal); tablet/desktop: tombol nomor soal */}
      <div className="flex shrink-0 gap-1 px-4 pb-3 sm:hidden" role="progressbar" aria-valuemin={0} aria-valuemax={pool.length} aria-valuenow={done} aria-label="Soal terjawab">
        {pool.map((i, n) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              checked[i] ? (isRight(questions[i], answers[i]) ? "bg-success" : "bg-danger") : n === pos ? "bg-primary" : "bg-raised",
            )}
          />
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3 text-[13px] font-semibold max-sm:hidden">
        <span className="text-muted">
          Soal {pos + 1} dari {pool.length}
        </span>
        <span className="tabular-nums text-muted">
          <span className="text-success">{right} benar</span> · {done - right} salah
        </span>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5 max-sm:hidden" aria-label="Nomor soal">
        {pool.map((i, n) => (
          <button
            key={i}
            type="button"
            onClick={() => go(n)}
            aria-label={`Soal ${n + 1}`}
            aria-current={n === pos ? "step" : undefined}
            className={cn(
              "size-8 rounded-lg text-xs font-bold transition-colors pointer-coarse:size-[44px]",
              n === pos
                ? "bg-primary text-on-primary"
                : checked[i]
                  ? isRight(questions[i], answers[i])
                    ? "bg-success-soft text-success"
                    : "bg-danger-soft text-danger"
                  : "border border-line text-muted hover:border-primary/50",
            )}
          >
            {n + 1}
          </button>
        ))}
      </div>

      <div ref={scroller} className="max-sm:min-h-0 max-sm:flex-1 max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:px-4 max-sm:pb-4">
        {practice && (
          <p className="mb-3 rounded-2xl bg-primary-soft px-4 py-2 text-[13px] font-semibold text-primary sm:py-2.5 sm:text-sm">
            Latihan ulang: {pool.length} soal yang tadi salah (tidak dicatat sebagai nilai).
          </p>
        )}
        <section key={qi} className="fade-up sm:rounded-3xl sm:border-2 sm:border-line sm:bg-card sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-primary">
            {bs ? "Benar atau salah?" : isBlank(q) ? "Isi titik-titik" : "Pilih satu jawaban"}
            {typeof q.chapter === "number" && chapterTitles[q.chapter] && <span className="text-muted"> · Bab {q.chapter + 1}</span>}
          </p>
          <p className="mt-2 text-[17px] font-semibold leading-relaxed">
            {isBlank(q) ? <BlankSentence text={q.question} fill={isChecked ? String(a ?? "") : undefined} right={ok} /> : q.question}
          </p>

          {isBlank(q) ? (
            <form
              className="mt-4 sm:mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                check();
              }}
            >
              <input
                ref={input}
                value={typeof a === "string" ? a : ""}
                onChange={(e) => choose(e.target.value)}
                disabled={isChecked}
                maxLength={120}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                placeholder="Ketik jawabanmu…"
                aria-label="Jawaban"
                className={cn(
                  "h-12 w-full rounded-2xl border-2 bg-card px-4 text-[16px] font-semibold outline-none transition-colors focus:border-primary sm:bg-paper/60 sm:text-[15px]",
                  isChecked ? (ok ? "border-success" : "border-danger") : "border-line",
                )}
              />
            </form>
          ) : (
            <div className={cn("mt-4 gap-2 sm:mt-5", bs ? "grid grid-cols-2" : "space-y-2")}>
              {q.options.map((o, j) => {
                const picked = a === j;
                const state = isChecked ? (j === q.answerIndex ? "right" : picked ? "wrong" : "idle") : picked ? "picked" : "idle";
                return (
                  <button
                    key={j}
                    type="button"
                    data-option
                    onClick={() => choose(j)}
                    disabled={isChecked}
                    aria-pressed={picked}
                    className={cn(
                      "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-left text-[15px] leading-snug transition-colors disabled:cursor-default",
                      bs && "justify-center py-4 font-bold",
                      state === "right" && "border-success bg-success-soft",
                      state === "wrong" && "border-danger bg-danger-soft",
                      state === "picked" && "border-primary bg-primary-soft",
                      state === "idle" && cn("border-line", !isChecked && "hover:border-primary/50", isChecked && "opacity-70"),
                    )}
                  >
                    {!bs && (
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border-2 border-line text-xs font-bold text-muted",
                          state === "picked" && "border-primary bg-primary text-on-primary",
                          state === "right" && "border-success bg-success text-white",
                          state === "wrong" && "border-danger bg-danger text-white",
                        )}
                      >
                        {String.fromCharCode(65 + j)}
                      </span>
                    )}
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
          )}

          {isChecked && (
            <div ref={feedback} role="status" className={cn("pop-in mt-4 scroll-mt-4 rounded-2xl border-2 p-4", ok ? "border-success/40 bg-success-soft" : "border-danger/30 bg-danger-soft")}>
              <p className={cn("flex items-center gap-2 font-bold", ok ? "text-success" : "text-danger")}>
                {ok ? <CheckCircle2 className="size-5 shrink-0" /> : <XCircle className="size-5 shrink-0" />}
                {ok ? "Tepat!" : isBlank(q) ? `Belum tepat. Jawabannya: ${q.answer}` : bs ? `Belum tepat. Pernyataan ini ${q.answerIndex === 0 ? "benar" : "salah"}.` : "Belum tepat."}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{q.explanation}</p>
              {!ok && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {chapterLink(q.chapter)}
                  {tutorHref && (
                    <Link href={`${tutorHref}?tanya=${encodeURIComponent(askAbout(q, a))}`} className={soft}>
                      <MessageCircleQuestion className="size-4" /> Tanya AI
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="shrink-0 max-sm:border-t-2 max-sm:border-line max-sm:bg-paper max-sm:pb-4 max-sm:pl-3 max-sm:pr-[124px] max-sm:pt-3 sm:mt-4">
        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" size="lg" disabled={pos === 0} onClick={() => go(pos - 1)} aria-label="Soal sebelumnya" className="shrink-0 px-4 sm:px-6">
            <ChevronLeft className="size-4" />
            <span className="max-sm:hidden">Sebelumnya</span>
          </Button>
          {!isChecked ? (
            <Button size="lg" onClick={check} disabled={empty} className="max-sm:flex-1">
              Periksa
            </Button>
          ) : allDone ? (
            <Button size="lg" onClick={finish} loading={loading} className="max-sm:flex-1">
              Lihat hasil
            </Button>
          ) : pos < pool.length - 1 ? (
            <Button size="lg" onClick={() => go(pos + 1)} className="max-sm:flex-1">
              Berikutnya <ChevronRight className="size-4" />
            </Button>
          ) : (
            <Button size="lg" onClick={() => go(firstOpen)} className="max-sm:flex-1">
              Soal yang belum
            </Button>
          )}
        </div>
        <div className="mt-2 empty:hidden"><ErrorText>{error}</ErrorText></div>
        <p className="mt-3 text-center text-xs text-muted max-lg:hidden">
          {isBlank(q) ? "Enter = periksa / lanjut" : bs ? "Tombol B / S untuk memilih, Enter = periksa / lanjut" : "Tombol 1–4 atau A–D untuk memilih, Enter = periksa / lanjut"}
        </p>
      </div>
    </div>
  );
}
