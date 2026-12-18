"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { BookOpen, CalendarClock, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Flame, Layers, MessageCircleQuestion, Plus, RotateCw, X, XCircle } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { MathText } from "@/components/MathText";
import { ScoreRing } from "@/components/ScoreRing";
import { DailyGoalNote } from "@/components/DailyGoalNote";
import { playSound } from "@/lib/sound";
import type { XpStatus } from "@/lib/xp";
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
          <MathText text={p} />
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

/** Jawaban (opsi dengan huruf, teks isian) untuk ditampilkan; rumus ikut dirender. */
function AnswerView({ q, a }: { q: Q; a: Answer }) {
  if (a === null || a === "") return <>(tidak dijawab)</>;
  if (typeof a === "string") return <>{a}</>;
  return (
    <>
      {letter(q, a)}
      <MathText text={q.options[a] ?? ""} />
    </>
  );
}
const KeyView = ({ q }: { q: Q }) => (isBlank(q) ? <MathText text={q.answer!} /> : <AnswerView q={q} a={q.answerIndex} />);

/** Hasil percobaan terakhir: kuis yang sudah dikerjakan dibuka langsung ke hasilnya, bukan mulai ulang. */
export type LastAttempt = { answers: Answer[]; score: number; total: number; date: string; best: number; attempts: number };
type Result = { score: number; total: number; xp: number; past?: boolean; status?: XpStatus | null };

/**
 * Progres kuis yang belum selesai disimpan di perangkat (localStorage), supaya keluar di tengah jalan (tab HP tertutup,
 * pindah halaman) tidak menghapus jawaban. Hanya putaran penuh (bukan latihan ulang); dihapus saat hasil dikirim.
 */
type Saved = { answers: Answer[]; checked: boolean[]; pos: number; at: number };
const SAVE_TTL = 7 * 86_400_000;
const saveKey = (id: string) => `mhs_quiz_${id}`;
const noSubscribe = () => () => {};
function readSaved(raw: string | null, n: number): Saved | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Saved;
    if (!Array.isArray(s.answers) || s.answers.length !== n || !Array.isArray(s.checked) || s.checked.length !== n) return null;
    if (Date.now() - s.at > SAVE_TTL || !s.checked.some(Boolean)) return null;
    return s;
  } catch {
    return null;
  }
}
function writeSaved(id: string, s: Saved | null) {
  try {
    if (s) localStorage.setItem(saveKey(id), JSON.stringify(s));
    else localStorage.removeItem(saveKey(id));
  } catch {}
}

/** Kalimat di bilah bawah setelah "Periksa" (gaya aplikasi belajar): pujian singkat atau penyemangat, bukan vonis. */
const PRAISE = ["Mantap!", "Tepat sekali!", "Keren!", "Benar!", "Bagus sekali!", "Pintar!"];
const ENCOURAGE = ["Belum tepat, tidak apa-apa.", "Hampir! Cek pembahasannya.", "Salah itu bagian dari belajar.", "Pelajari pembahasannya, lalu lanjut."];

/**
 * Mengerjakan kuis dengan umpan balik langsung (lebih membantu belajar daripada menunggu akhir): pilih/ketik jawaban →
 * "Periksa" → benar/salah + pembahasan + tautan ke bab asal + "Tanya AI". Di akhir: nilai + "Langkah berikutnya"
 * (pahami kesalahan → baca ulang bab yang lemah → uji lagi yang salah → ulangi semua setelah jeda) + pembahasan.
 * Keyboard: 1–4 / A–D pilih, B/S benar-salah, Enter periksa/lanjut.
 */
export function QuizPlayer({
  id,
  questions,
  listHref,
  tutorHref,
  chapterHref,
  chapterTitles = [],
  last,
  flashcardHref,
}: {
  id: string;
  questions: Q[];
  listHref: string;
  tutorHref?: string;
  chapterHref?: string;
  chapterTitles?: string[];
  last?: LastAttempt | null;
  /** Halaman Flashcards materi ini (untuk "Masukkan soal yang salah ke Flashcards"). */
  flashcardHref?: string;
}) {
  const [answers, setAnswers] = useState<Answer[]>(() => questions.map((_, i) => last?.answers[i] ?? null));
  const [checked, setChecked] = useState<boolean[]>(() => questions.map(() => !!last));
  const [pool, setPool] = useState<number[]>(() => questions.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [practice, setPractice] = useState(false);
  const [result, setResult] = useState<Result | null>(() => (last ? { score: last.score, total: last.total, xp: 0, past: true } : null));
  const [showAll, setShowAll] = useState(false);
  // Jawaban benar beruntun (combo) dalam sesi ini; `lastChecked` = soal terakhir yang diperiksa (chip combo hanya di sana)
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [lastChecked, setLastChecked] = useState(-1);
  const [resumeDismissed, setResumeDismissed] = useState(false);
  // Progres tersimpan dari kunjungan sebelumnya (dibaca setelah hidrasi; server selalu null)
  const savedRaw = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return localStorage.getItem(saveKey(id));
      } catch {
        return null;
      }
    },
    () => null,
  );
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
    const good = isRight(q, a);
    const next = good ? combo + 1 : 0;
    const nowChecked = checked.map((v, k) => (k === qi ? true : v));
    if (!practice) writeSaved(id, { answers, checked: nowChecked, pos, at: Date.now() });
    setChecked(nowChecked);
    setCombo(next);
    setBestCombo((b) => Math.max(b, next));
    setLastChecked(qi);
    playSound(good ? "benar" : "salah");
  }
  function go(to: number) {
    setPos(Math.min(Math.max(to, 0), pool.length - 1));
  }

  async function finish() {
    if (practice) {
      setResult({ score: right, total: pool.length, xp: 0 });
      playSound("selesai");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api<Result>(`/api/quiz/${id}/attempt`, { json: { answers } });
      writeSaved(id, null);
      setResult(res);
      playSound(res.status?.reachedNow ? "target" : "selesai");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function resume(s: Saved) {
    setAnswers(s.answers);
    setChecked(s.checked);
    setPool(questions.map((_, i) => i));
    setPos(Math.min(Math.max(s.pos, 0), questions.length - 1));
    setPractice(false);
    setResumeDismissed(true);
  }
  function discardSaved() {
    writeSaved(id, null);
    setResumeDismissed(true);
  }

  function restart(only?: number[]) {
    const set = only ?? questions.map((_, i) => i);
    setAnswers((prev) => prev.map((v, k) => (set.includes(k) ? null : v)));
    setChecked((prev) => prev.map((v, k) => (set.includes(k) ? false : v)));
    setPool(set);
    setPos(0);
    setPractice(!!only);
    setResult(null);
    setShowAll(false);
    setCombo(0);
    setBestCombo(0);
    setLastChecked(-1);
    setResumeDismissed(true); // mulai ulang dengan sengaja: jangan tawarkan progres lama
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
    // Diagnosis per bab: bab yang punya soal salah perlu dibaca ulang, sisanya sudah kuat
    const known = (c?: number): c is number => typeof c === "number" && !!chapterTitles[c];
    const missed = new Map<number, number>();
    for (const i of wrong) {
      const c = questions[i].chapter;
      if (known(c)) missed.set(c, (missed.get(c) ?? 0) + 1);
    }
    const weak = [...missed.keys()].sort((a, b) => a - b);
    const strong = [...new Set(pool.map((i) => questions[i].chapter).filter(known))].filter((c) => !missed.has(c)).sort((a, b) => a - b);
    const shown = showAll || !wrong.length ? pool : wrong;
    const grade =
      pct >= 80
        ? { label: "Sudah kuat", tone: "text-success", note: "Pertahankan dengan mengulangnya beberapa hari lagi." }
        : pct >= 60
          ? { label: "Hampir kuat", tone: "text-sun", note: "Tinggal merapikan bagian yang masih keliru." }
          : { label: "Perlu diperkuat", tone: "text-danger", note: "Perbaiki dulu bagian yang keliru, baru uji lagi." };
    const kicker = result.past && last ? `Hasil terakhir · ${last.date}` : practice ? "Latihan ulang · tidak dicatat" : "Kuis selesai";
    const third =
      result.past && last && last.attempts > 1
        ? { label: "Terbaik", value: `${last.best}/${last.total}`, tone: "text-ink" }
        : result.xp > 0
          ? { label: "XP", value: `+${result.xp}`, tone: "text-primary" }
          : { label: "Soal", value: String(result.total), tone: "text-ink" };
    const stats = [
      { label: "Benar", value: String(result.score), tone: "text-success" },
      { label: "Salah", value: String(result.total - result.score), tone: result.total > result.score ? "text-danger" : "text-ink" },
      third,
    ];

    // Metode perbaikan: pahami kesalahan → baca ulang bagian yang lemah → uji lagi tanpa melihat → ulangi semua setelah jeda
    const steps: { title: string; body?: string; action?: React.ReactNode }[] = [
      {
        title: "Pahami kesalahanmu",
        body: "Cari tahu kenapa jawabanmu keliru, bukan hanya apa jawaban yang benar.",
        action: (
          <a href="#pembahasan" className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline pointer-coarse:min-h-[44px]">
            Lihat pembahasan {wrong.length} soal <ChevronDown className="size-4" />
          </a>
        ),
      },
    ];
    if (weak.length && chapterHref) {
      steps.push({
        title: "Baca ulang bab yang lemah",
        action: (
          <>
            <ul className="divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line">
              {weak.map((c) => (
                <li key={c}>
                  <Link href={`${chapterHref}/${c + 1}`} className="group flex min-h-[48px] items-center gap-3 px-3 py-2 transition-colors hover:bg-raised">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-raised text-xs font-bold text-muted group-hover:bg-card">{c + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold group-hover:text-primary">{chapterTitles[c]}</span>
                    <span className="shrink-0 text-[12px] font-semibold text-danger">{missed.get(c)} salah</span>
                    <ChevronRight className="size-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
            {strong.length > 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted">
                <CheckCircle2 className="size-4 shrink-0 text-success" /> Bab {strong.map((c) => c + 1).join(", ")} sudah kuat
              </p>
            )}
          </>
        ),
      });
    }
    steps.push({
      title: "Uji lagi tanpa melihat catatan",
      body: "Mengingat sendiri membuat materi lebih melekat daripada membaca ulang.",
      action: (
        <Button onClick={() => restart(wrong)} className="max-sm:w-full">
          <RotateCw className="size-4" /> Ulangi {wrong.length} soal yang salah
        </Button>
      ),
    });
    if (flashcardHref)
      steps.push({
        title: "Jadwalkan pengulangan",
        body: "Soal yang salah dijadikan flashcard, lalu muncul lagi tepat sebelum kamu lupa.",
        action: <ToCards quizId={id} indices={wrong} href={flashcardHref} />,
      });

    return (
      <div className="space-y-4">
        <section className="pop-in rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">{kicker}</p>
          <div className="mt-3 flex items-center gap-4 sm:gap-5">
            <ScoreRing score={pct} size={84} label={`${pct}%`} />
            <div className="min-w-0 flex-1">
              <h2 className={cn("text-xl font-bold leading-tight", grade.tone)}>{grade.label}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{grade.note}</p>
              {!result.past && bestCombo >= 3 && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-bold text-sun">
                  <Flame className="size-4" fill="currentColor" strokeWidth={1.5} /> Rekor beruntun: {bestCombo} benar
                </p>
              )}
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-3 rounded-2xl bg-paper py-3">
            {stats.map((s, k) => (
              <div key={s.label} className={cn("flex flex-col-reverse items-center gap-0.5", k > 0 && "border-l-2 border-line")}>
                <dt className="text-[12px] font-semibold text-muted">{s.label}</dt>
                <dd className={cn("text-xl font-bold tabular-nums", s.tone)}>{s.value}</dd>
              </div>
            ))}
          </dl>
          {result.status && <DailyGoalNote status={result.status} className="mt-3" />}
        </section>

        <section aria-labelledby="langkah" className="rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
          <h2 id="langkah" className="font-bold">
            {wrong.length ? "Cara memperbaikinya" : "Langkah berikutnya"}
          </h2>
          {wrong.length ? (
            <>
              <ol className="mt-4">
                {steps.map((s, k) => (
                  <li key={s.title} className="relative flex gap-3.5 pb-6 last:pb-0">
                    {k < steps.length - 1 && <span aria-hidden className="absolute bottom-1.5 left-[13px] top-9 w-0.5 rounded-full bg-line" />}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-bold text-primary">{k + 1}</span>
                    <div className="min-w-0 flex-1 pt-[3px]">
                      <p className="font-semibold leading-snug">{s.title}</p>
                      {s.body && <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{s.body}</p>}
                      {s.action && <div className="mt-2.5">{s.action}</div>}
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex gap-3 rounded-2xl bg-paper p-3.5">
                <CalendarClock className="mt-0.5 size-5 shrink-0 text-info" />
                <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-muted">
                  <p>
                    <span className="font-semibold text-ink">Kerjakan ulang semua soal 1–2 hari lagi.</span> Jeda membuat ingatan lebih awet daripada mengulang sekarang juga.
                  </p>
                  <button type="button" onClick={() => restart()} className="mt-1 font-semibold text-primary hover:underline pointer-coarse:min-h-[44px]">
                    Kerjakan ulang sekarang
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {practice
                  ? "Soal yang tadi salah sekarang sudah benar. Kerjakan ulang semua soal 1–2 hari lagi untuk memastikan kamu masih ingat."
                  : "Untuk memastikan kamu benar-benar paham, bukan kebetulan ingat, kerjakan ulang kuis ini 2–3 hari lagi atau buat kuis dengan tingkat lebih sulit."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={listHref} className="btn-3d inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:brightness-105 pointer-coarse:min-h-[44px]">
                  <Plus className="size-4" /> Buat kuis baru
                </Link>
                <Button variant="secondary" onClick={() => restart()}>
                  <RotateCw className="size-4" /> Kerjakan ulang semua
                </Button>
              </div>
            </>
          )}
        </section>

        <div id="pembahasan" className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 pt-3">
          <h2 className="font-bold">Pembahasan</h2>
          {wrong.length > 0 && wrong.length < pool.length && (
            <div role="radiogroup" aria-label="Tampilkan pembahasan" className="flex rounded-full border-2 border-line bg-card p-1 dark:bg-raised">
              {[
                { v: false, label: `Yang salah (${wrong.length})` },
                { v: true, label: `Semua (${pool.length})` },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={showAll === o.v}
                  onClick={() => setShowAll(o.v)}
                  className={cn(
                    "h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors pointer-coarse:h-10",
                    showAll === o.v ? "bg-raised text-ink dark:bg-paper" : "text-muted hover:text-ink",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {shown.map((i) => {
          const n = pool.indexOf(i);
          const item = questions[i];
          const ok = isRight(item, answers[i]);
          return (
            <article key={i} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold", ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}
                  aria-hidden
                >
                  {ok ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={3} />}
                </span>
                <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
                  Soal {n + 1}
                  {known(item.chapter) && <> · Bab {item.chapter + 1}</>}
                  <span className="sr-only">, {ok ? "benar" : "salah"}</span>
                </p>
              </div>
              <p className="mt-2.5 font-semibold leading-relaxed">
                {isBlank(item) ? <BlankSentence text={item.question} /> : <MathText text={item.question} />}
              </p>
              <div className="mt-3 space-y-2 text-sm">
                <div className={cn("rounded-xl border-2 px-3 py-2", ok ? "border-success/40 bg-success-soft" : "border-danger/30 bg-danger-soft")}>
                  <span className="block text-[11.5px] font-semibold text-muted">Jawabanmu</span>
                  <span className={cn("font-semibold", ok ? "text-success" : "text-danger")}>
                    <AnswerView q={item} a={answers[i]} />
                  </span>
                </div>
                {!ok && (
                  <div className="rounded-xl border-2 border-success/40 bg-success-soft px-3 py-2">
                    <span className="block text-[11.5px] font-semibold text-muted">Jawaban benar</span>
                    <span className="font-semibold text-success">
                      <KeyView q={item} />
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-sm leading-relaxed">
                <MathText text={item.explanation} />
              </p>
              {!ok && (
                <div className="mt-3 flex flex-wrap gap-2">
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
  const saved = !practice && !resumeDismissed && done === 0 ? readSaved(savedRaw, questions.length) : null;

  return (
    // HP (<640px): layar penuh tanpa gulir halaman seperti Mind Map; hanya isi soal yang bisa digeser bila panjang,
    // tombol aksi menempel di bawah.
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
              checked[i] ? (isRight(questions[i], answers[i]) ? "bg-success" : "bg-danger") : n === pos ? "bg-muted/30" : "bg-raised",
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
        {saved && (
          <div role="status" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-info-soft px-4 py-3 text-[13px] sm:text-sm">
            <p className="min-w-0 flex-1 font-semibold text-ink">
              Kamu sempat mengerjakan kuis ini ({saved.checked.filter(Boolean).length}/{questions.length} terjawab).
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={discardSaved} className="px-3 py-2 text-[13px]">
                Mulai dari awal
              </Button>
              <Button onClick={() => resume(saved)} className="px-4 py-2 text-[13px]">
                Lanjutkan
              </Button>
            </div>
          </div>
        )}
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
            {isBlank(q) ? <BlankSentence text={q.question} fill={isChecked ? String(a ?? "") : undefined} right={ok} /> : <MathText text={q.question} />}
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
                    <span>
                      <MathText text={o} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {isChecked && (
            <div ref={feedback} role="status" className={cn("pop-in mt-4 scroll-mt-4 rounded-2xl border-2 p-4", ok ? "border-success/40 bg-success-soft" : "border-danger/30 bg-danger-soft")}>
              <p className={cn("flex items-center gap-2 font-bold", ok ? "text-success" : "text-danger")}>
                {ok ? <CheckCircle2 className="size-5 shrink-0" /> : <XCircle className="size-5 shrink-0" />}
                {ok ? "Tepat!" : isBlank(q) ? <span>Belum tepat. Jawabannya: <MathText text={q.answer ?? ""} /></span> : bs ? `Belum tepat. Pernyataan ini ${q.answerIndex === 0 ? "benar" : "salah"}.` : "Belum tepat."}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">
                <MathText text={q.explanation} />
              </p>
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

      {/* Bilah aksi: setelah "Periksa" berubah hijau/merah dengan pujian atau penyemangat (gaya aplikasi belajar) */}
      <div
        className={cn(
          "shrink-0 transition-colors max-sm:border-t-2 max-sm:px-3 max-sm:pb-4 max-sm:pt-3 sm:mt-4",
          !isChecked && "max-sm:border-line max-sm:bg-paper",
          isChecked && "sm:rounded-3xl sm:border-2 sm:p-4",
          isChecked && (ok ? "border-success/40 bg-success-soft" : "border-danger/30 bg-danger-soft"),
        )}
      >
        {isChecked && (
          <p key={qi} aria-hidden className={cn("pop-in mb-3 flex items-center gap-2.5 font-bold", ok ? "text-success" : "text-danger")}>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-white", ok ? "bg-success-solid" : "bg-danger-solid")}>
              {ok ? <Check className="size-5" strokeWidth={3} /> : <X className="size-5" strokeWidth={3} />}
            </span>
            <span className="min-w-0 flex-1">{ok ? PRAISE[qi % PRAISE.length] : ENCOURAGE[qi % ENCOURAGE.length]}</span>
            {ok && qi === lastChecked && combo >= 2 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[12.5px] text-sun">
                <Flame className="flicker size-4" fill="currentColor" strokeWidth={1.5} /> {combo} beruntun
              </span>
            )}
          </p>
        )}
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
            <Button size="lg" variant={ok ? "success" : "primary"} onClick={finish} loading={loading} className="max-sm:flex-1">
              Lihat hasil
            </Button>
          ) : pos < pool.length - 1 ? (
            <Button size="lg" variant={ok ? "success" : "primary"} onClick={() => go(pos + 1)} className="max-sm:flex-1">
              Berikutnya <ChevronRight className="size-4" />
            </Button>
          ) : (
            <Button size="lg" variant={ok ? "success" : "primary"} onClick={() => go(firstOpen)} className="max-sm:flex-1">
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

/** Soal yang salah → flashcard (pengulangan berjarak), sekali klik; setelahnya tautan ke Flashcards. */
function ToCards({ quizId, indices, href }: { quizId: string; indices: number[]; href: string }) {
  const [state, setState] = useState<"idle" | "busy" | { added: number; skipped: number }>("idle");
  const [error, setError] = useState("");
  async function add() {
    setState("busy");
    setError("");
    try {
      setState(await api<{ added: number; skipped: number }>(`/api/quiz/${quizId}/cards`, { json: { indices } }));
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }
  if (typeof state === "object")
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-success">
          <CheckCircle2 className="size-4" />
          {state.added ? `${state.added} kartu ditambahkan` : "Semua soal ini sudah ada di Flashcards"}
        </span>
        <Link href={href} className="font-semibold text-primary hover:underline">
          Buka Flashcards
        </Link>
      </p>
    );
  return (
    <>
      <Button variant="secondary" onClick={add} loading={state === "busy"} className="rounded-xl border-2 max-sm:w-full">
        {state !== "busy" && <Layers className="size-4" />} Masukkan {indices.length} soal ke Flashcards
      </Button>
      {error && (
        <div className="mt-2">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </>
  );
}
