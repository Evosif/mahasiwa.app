"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  ArrowUp, BookOpen, Bold, Check, CircleCheck, CircleX, Code, Italic, Lightbulb, Link2, List, ListChecks, MessageCircleQuestion, Plus, Quote, RotateCw,
  Sigma, Strikethrough, Table2, TriangleAlert, Underline,
} from "lucide-react";
import { BabIcon, ChatIcon, FlashcardsIcon, KuisIcon, MindMapIcon } from "@/components/NoteIcons";
import { MascotFace } from "@/components/Mascot";
import { ScoreRing } from "@/components/ScoreRing";
import { cn } from "@/lib/utils";

/* Etalase fitur di landing page: satu materi contoh (Elastisitas, Pengantar Ekonomi), enam cara belajar.
   Kuis & Flashcards bisa dicoba langsung. Tampilannya tiruan dari aplikasi (token warna, kelas .flip-* dan .mm-* yang sama),
   isinya hanya contoh. Pola tab: role=tablist, panah/Home/End berpindah tab. */

type Icon = React.ComponentType<{ className?: string; strokeWidth?: number }>;
type TabKey = "catatan" | "mindmap" | "jelaskan" | "flashcard" | "kuis" | "tanya";

const TABS: { key: TabKey; short: string; name: string; desc: string; icon: Icon }[] = [
  {
    key: "catatan",
    short: "Catatan",
    name: "Catatan per bab",
    desc: "Materi panjang dipecah jadi bab-bab pendek dengan bahasa yang lugas: istilah dijelaskan dulu, lalu contoh nyata dan cek pemahaman. Semuanya bisa kamu edit sendiri.",
    icon: BabIcon,
  },
  {
    key: "mindmap",
    short: "Mind Map",
    name: "Mind Map per bab",
    desc: "Lihat gambaran besar tiap bab dalam satu peta. Geser, zoom, dan susun sendiri simpulnya, lalu klik simpul untuk penjelasannya.",
    icon: MindMapIcon,
  },
  {
    key: "jelaskan",
    short: "Jelaskan",
    name: "Jelaskan dengan kata-katamu",
    desc: "Tulis penjelasanmu di akhir bab. AI menilai, menunjukkan yang sudah tepat dan yang terlewat, lalu memberi pertanyaan lanjutan.",
    icon: Lightbulb,
  },
  {
    key: "flashcard",
    short: "Flashcards",
    name: "Flashcards berjarak",
    desc: "Kartu dari materimu muncul lagi tepat sebelum kamu lupa (pengulangan berjarak), bukan hafalan semalam suntuk.",
    icon: FlashcardsIcon,
  },
  {
    key: "kuis",
    short: "Kuis",
    name: "Kuis dengan pembahasan",
    desc: "Pilihan ganda, benar-salah, atau isian. Tiap soal langsung dibahas, lengkap dengan tautan ke bab yang perlu dibaca ulang.",
    icon: KuisIcon,
  },
  {
    key: "tanya",
    short: "Tanya AI",
    name: "Tanya AI",
    desc: "Tutor yang menjawab dari catatanmu sendiri, bertahap dan dengan contoh. Jawaban yang bagus bisa langsung ditambahkan ke catatan.",
    icon: ChatIcon,
  },
];

const PANELS: Record<TabKey, () => React.JSX.Element> = {
  catatan: NotePanel,
  mindmap: MindPanel,
  jelaskan: ExplainPanel,
  flashcard: FlashPanel,
  kuis: QuizPanel,
  tanya: ChatPanel,
};

export function Showcase() {
  const uid = useId();
  const [tab, setTab] = useState<TabKey>("catatan");
  const refs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const Panel = PANELS[tab];

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = TABS.findIndex((t) => t.key === tab);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].key);
    refs.current[TABS[next].key]?.focus();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,330px)_minmax(0,1fr)] lg:gap-8">
      <div role="tablist" aria-label="Cara belajar" onKeyDown={onKeyDown} className="grid grid-cols-3 gap-2 lg:flex lg:flex-col lg:gap-1.5">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[t.key] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.key}`}
              aria-selected={on}
              aria-controls={`${uid}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1.5 py-3 text-center text-[12.5px] font-bold leading-tight transition-colors",
                "lg:flex-row lg:items-start lg:justify-start lg:gap-3.5 lg:px-3.5 lg:py-3 lg:text-left lg:text-[15px]",
                on
                  ? "border-primary bg-primary-soft text-primary lg:bg-card lg:text-ink lg:shadow-[0_4px_0_var(--primary-ink)]"
                  : "border-line bg-card text-ink hover:border-primary/50 lg:border-transparent lg:bg-transparent lg:hover:border-line lg:hover:bg-card",
              )}
            >
              <span className={cn("grid shrink-0 place-items-center lg:size-10 lg:rounded-full", on ? "text-primary lg:bg-primary-soft" : "text-muted lg:bg-raised")}>
                <t.icon className="size-5" strokeWidth={1.8} />
              </span>
              <span className="min-w-0 lg:pt-2">
                <span className="lg:hidden">{t.short}</span>
                <span className="hidden lg:block">{t.name}</span>
                {on && <span className="mt-1 hidden text-[13.5px] font-normal leading-relaxed text-muted lg:block">{t.desc}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        <p className="mb-3 text-[14.5px] leading-relaxed text-muted lg:hidden">
          <b className="text-ink">{current.name}.</b> {current.desc}
        </p>
        <div
          key={tab}
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={`${uid}-tab-${tab}`}
          className="animate-in flex min-h-[420px] flex-col rounded-3xl border-2 border-line bg-card p-3.5 shadow-[0_6px_0_var(--line)] sm:p-5 lg:min-h-[480px]"
        >
          <Panel />
        </div>
      </div>
    </div>
  );
}

/* ---------- Catatan ---------- */

const TOOLS: { icon: Icon; on?: boolean; extra?: boolean }[] = [
  { icon: Bold, on: true },
  { icon: Italic },
  { icon: Underline },
  { icon: Strikethrough },
  { icon: List },
  { icon: ListChecks, extra: true },
  { icon: Quote, extra: true },
  { icon: Code, extra: true },
  { icon: Link2, extra: true },
  { icon: Table2, extra: true },
  { icon: Sigma, extra: true },
];

function NotePanel() {
  return (
    <div className="flex-1">
      <p className="text-xs font-semibold text-muted">Pengantar Ekonomi › Bab 2</p>
      <p className="mt-1 font-display text-[22px] font-bold leading-tight sm:text-[26px]">Elastisitas harga permintaan</p>
      <div aria-hidden className="mt-3 flex items-center gap-1 overflow-hidden rounded-2xl border-2 border-line bg-paper p-1.5">
        <span className="mr-1 inline-flex h-8 shrink-0 items-center rounded-lg bg-card px-2.5 text-[12.5px] font-semibold">Biasa</span>
        {TOOLS.map((t, i) => (
          <span key={i} className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-muted", t.on && "bg-raised text-ink", t.extra && "hidden sm:grid")}>
            <t.icon className="size-4" strokeWidth={1.8} />
          </span>
        ))}
      </div>
      <div className="mt-4 space-y-3 text-[14.5px] leading-relaxed">
        <p>Elastisitas mengukur seberapa besar jumlah yang dibeli berubah ketika harga berubah. Makin peka pembeli terhadap harga, makin besar angkanya.</p>
        <p className="pt-1 font-display text-[17px] font-bold">Cara menghitungnya</p>
        <p className="rounded-2xl bg-paper px-4 py-3 text-center font-semibold tracking-wide">E = %ΔQ ÷ %ΔP</p>
        <p>Contoh: harga tiket naik 10% dan penumpang turun 20%, jadi E = 20 ÷ 10 = 2.</p>
        <div className="flex gap-3 rounded-2xl bg-primary-soft px-4 py-3">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            <b className="text-primary">Intinya:</b> kalau E &gt; 1, permintaan elastis. Pembeli sangat peka terhadap harga.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Mind map: SVG statis dengan kelas .mm-* yang sama dengan peta di aplikasi ---------- */

type Tone = "info" | "success" | "sun" | "primary";
const BRANCHES: { label: string; tone: Tone; leaves: string[] }[] = [
  { label: "Jenis", tone: "info", leaves: ["Elastis", "Inelastis"] },
  { label: "Rumus", tone: "success", leaves: ["%ΔQ ÷ %ΔP"] },
  { label: "Faktor", tone: "sun", leaves: ["Kebutuhan", "Pengganti"] },
  { label: "Dampak", tone: "primary", leaves: ["Pendapatan"] },
];
const ROOT = { x: 8, w: 124, h: 44 };
const BRANCH = { x: 172, w: 92, h: 34 };
const LEAF = { x: 304, w: 108, h: 30, gap: 18 };

const MAP = (() => {
  let y = 18;
  const branches = BRANCHES.map((b) => {
    const leaves = b.leaves.map((label) => {
      const top = y;
      y += LEAF.h + LEAF.gap;
      return { label, top };
    });
    const cy = (leaves[0].top + leaves[leaves.length - 1].top + LEAF.h) / 2;
    return { ...b, leaves, cy };
  });
  return { branches, rootCy: branches.reduce((s, b) => s + b.cy, 0) / branches.length, height: y - LEAF.gap + 18 };
})();

const curve = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}C${x1 + 28} ${y1} ${x2 - 28} ${y2} ${x2} ${y2}`;

function MapNode({ x, y, w, h, depth, tone, label }: { x: number; y: number; w: number; h: number; depth: 0 | 1 | 2; tone: Tone; label: string }) {
  const r = [18, 15, 12][depth];
  const base = [4, 3, 2][depth];
  return (
    <g
      className={cn("mm-node", `mm-d${depth}`)}
      transform={`translate(${x} ${y})`}
      style={{ cursor: "default", "--c": `var(--${tone})`, "--cs": `var(--${tone}-soft)` } as CSSProperties}
    >
      <rect className="mm-base" y={base} width={w} height={h} rx={r} />
      <rect className="mm-box" width={w} height={h} rx={r} />
      <text className="mm-text" style={{ fontSize: [16, 14.5, 13.5][depth], fontWeight: [700, 600, 500][depth] }}>
        <tspan x={w / 2} y={h / 2}>
          {label}
        </tspan>
      </text>
    </g>
  );
}

function MindPanel() {
  return (
    <div className="relative flex-1">
      <p className="absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-20px)] rounded-2xl bg-raised/85 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
        Mind Map · Bab 2 · seret simpul untuk menyusun sendiri
      </p>
      <div
        className="grid h-full min-h-[380px] place-items-center rounded-2xl border-2 border-line bg-paper px-2 pb-3 pt-10 lg:min-h-[440px]"
        style={{ backgroundImage: "radial-gradient(circle, var(--line) 1.1px, transparent 1.6px)", backgroundSize: "22px 22px" }}
      >
        <svg viewBox={`0 0 420 ${MAP.height}`} role="img" aria-label="Contoh mind map: Elastisitas bercabang ke Jenis, Rumus, Faktor, dan Dampak" className="h-auto w-full max-w-[520px]">
          <g>
            {MAP.branches.map((b) => (
              <g key={b.label} style={{ "--c": `var(--${b.tone})` } as CSSProperties}>
                <path className="mm-edge" d={curve(ROOT.x + ROOT.w, MAP.rootCy, BRANCH.x, b.cy)} strokeWidth={2.75} strokeOpacity={0.9} />
                {b.leaves.map((l) => (
                  <path key={l.label} className="mm-edge" d={curve(BRANCH.x + BRANCH.w, b.cy, LEAF.x, l.top + LEAF.h / 2)} strokeWidth={2} strokeOpacity={0.65} />
                ))}
              </g>
            ))}
          </g>
          <MapNode x={ROOT.x} y={MAP.rootCy - ROOT.h / 2} w={ROOT.w} h={ROOT.h} depth={0} tone="primary" label="Elastisitas" />
          {MAP.branches.map((b) => (
            <g key={b.label}>
              <MapNode x={BRANCH.x} y={b.cy - BRANCH.h / 2} w={BRANCH.w} h={BRANCH.h} depth={1} tone={b.tone} label={b.label} />
              {b.leaves.map((l) => (
                <MapNode key={l.label} x={LEAF.x} y={l.top} w={LEAF.w} h={LEAF.h} depth={2} tone={b.tone} label={l.label} />
              ))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ---------- Jelaskan dengan kata-katamu ---------- */

function ExplainPanel() {
  return (
    <div className="flex-1 space-y-3">
      <div className="rounded-2xl border-2 border-line bg-paper p-4">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">Penjelasanmu</p>
        <p className="mt-1.5 text-[14px] leading-relaxed">
          Elastisitas itu ukuran seberapa peka pembeli terhadap kenaikan harga. Kalau harga tiket naik 10% dan penumpang turun 20%, berarti permintaannya elastis.
        </p>
      </div>
      <div className="rounded-2xl border-2 border-line bg-card p-4">
        <div className="flex items-center gap-4">
          <ScoreRing score={78} size={64} />
          <div className="min-w-0">
            <p className="font-bold leading-tight">Pemahamanmu sudah baik</p>
            <p className="mt-0.5 text-[13px] text-muted">Tinggal menambal satu bagian yang terlewat.</p>
          </div>
        </div>
        <div className="mt-3.5 space-y-2 text-[13.5px] leading-relaxed">
          <p className="flex gap-2.5 rounded-xl bg-success-soft px-3 py-2.5">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
            <span>
              <b className="text-success">Sudah tepat.</b> Ide utamanya benar: elastisitas = kepekaan pembeli terhadap harga.
            </span>
          </p>
          <p className="flex gap-2.5 rounded-xl bg-sun-soft px-3 py-2.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-sun" />
            <span>
              <b className="text-sun">Yang terlewat.</b> Rumusnya belum disebut: E = %ΔQ ÷ %ΔP, dan permintaan elastis bila E &gt; 1.
            </span>
          </p>
          <p className="flex gap-2.5 rounded-xl bg-primary-soft px-3 py-2.5">
            <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <b className="text-primary">Coba jelaskan:</b> kalau E = 0,5, apa yang terjadi pada pendapatan penjual saat harga naik?
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Flashcards (bisa dicoba) ---------- */

const GRADES = [
  { label: "Lupa", wait: "10 mnt", cls: "text-danger hover:border-danger/50" },
  { label: "Sulit", wait: "besok", cls: "text-sun hover:border-sun/50" },
  { label: "Bisa", wait: "besok", cls: "text-primary hover:border-primary/50" },
  { label: "Mudah", wait: "4 hari", cls: "text-success hover:border-success/50" },
];

function FlashPanel() {
  const [flipped, setFlipped] = useState(false);
  const [grade, setGrade] = useState<number | null>(null);
  const flip = () => setFlipped((f) => !f);
  const face = "flip-face absolute inset-0 flex flex-col rounded-3xl border-2 bg-card px-5 py-5 text-center";

  return (
    <div className="flex-1">
      <div className="mb-2 flex items-center justify-between gap-3 text-[13px] font-semibold text-muted">
        <span className="truncate">Pengantar Ekonomi</span>
        <span className="shrink-0 tabular-nums">2 / 12</span>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full w-[17%] rounded-full bg-primary" />
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Kembali ke pertanyaan" : "Lihat jawaban"}
        onClick={flip}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), flip())}
        className={cn("flip-card block h-[230px] w-full cursor-pointer select-none rounded-3xl sm:h-[250px]", flipped && "flipped")}
      >
        <div className="flip-inner relative h-full w-full">
          <div className={cn(face, "border-line shadow-[0_4px_0_var(--line)]")}>
            <div className="grid min-h-0 flex-1 place-items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Pertanyaan</p>
                <p className="mt-3 font-display text-[18px] font-bold leading-snug sm:text-[21px]">Kenapa kenaikan harga garam hampir tidak mengurangi jumlah yang dibeli?</p>
              </div>
            </div>
            <p className="mt-3 shrink-0 text-xs text-muted">Klik untuk lihat jawaban</p>
          </div>
          <div className={cn(face, "flip-back border-primary/50 shadow-[0_4px_0_var(--primary-ink)]")}>
            <div className="grid min-h-0 flex-1 place-items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Jawaban</p>
                <p className="mt-3 text-[15px] leading-relaxed sm:text-[16.5px]">Garam kebutuhan pokok, murah, dan sulit diganti. Pembeli tetap membeli, jadi permintaannya inelastis (E &lt; 1).</p>
              </div>
            </div>
            <p className="mt-3 shrink-0 text-xs text-muted">Klik untuk kembali ke pertanyaan</p>
          </div>
        </div>
      </div>

      <div className="mt-5 min-h-[76px]">
        {grade !== null ? (
          <div className="fade-up flex flex-col items-center gap-1.5 text-center">
            <p className="flex items-center gap-1.5 text-[14px] font-semibold">
              <CircleCheck className="size-5 fill-success text-card" /> Oke! Kartu ini muncul lagi {GRADES[grade].wait === "besok" ? "besok" : `${GRADES[grade].wait} lagi`}.
            </p>
            <button
              type="button"
              onClick={() => {
                setGrade(null);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-muted transition-colors hover:text-primary"
            >
              <RotateCw className="size-3.5" /> Coba lagi
            </button>
          </div>
        ) : flipped ? (
          <div className="fade-up grid grid-cols-4 gap-2">
            {GRADES.map((g, i) => (
              <button key={g.label} type="button" onClick={() => setGrade(i)} className={cn("rounded-2xl border-2 border-line bg-card py-2.5 text-center transition-colors", g.cls)}>
                <span className="block text-[13.5px] font-bold">{g.label}</span>
                <span className="block text-[11px] font-medium text-muted">{g.wait}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="pt-3 text-center text-[13px] text-muted">Klik kartunya untuk membalik, lalu nilai seberapa kamu ingat.</p>
        )}
      </div>
    </div>
  );
}

/* ---------- Kuis (bisa dicoba) ---------- */

const QUIZ = {
  question: "Harga tiket kereta naik 10% dan jumlah penumpang turun 20%. Permintaan tiket tersebut bersifat…",
  options: ["Inelastis (E < 1)", "Elastis (E > 1)", "Elastis uniter (E = 1)", "Inelastis sempurna (E = 0)"],
  answer: 1,
  explanation: "E = %ΔQ ÷ %ΔP = 20% ÷ 10% = 2. Karena E > 1, permintaan elastis: penumpang sangat peka terhadap kenaikan harga.",
};
const soft = "inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-card px-3 text-[12.5px] font-semibold text-ink";

function QuizPanel() {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const right = picked === QUIZ.answer;

  return (
    <div className="flex-1 space-y-3">
      <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
        <span>Soal 3 / 10</span>
        <span className="tabular-nums">
          <span className="text-success">{done && right ? 3 : 2} benar</span> · <span className="text-danger">{done && !right ? 1 : 0} salah</span>
        </span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < 2 ? "bg-success" : i === 2 ? (done ? (right ? "bg-success" : "bg-danger") : "bg-primary") : "bg-line")} />
        ))}
      </div>

      <div className="rounded-3xl border-2 border-line bg-paper p-4 sm:p-5">
        <p className="text-[15.5px] font-semibold leading-snug">{QUIZ.question}</p>
        <div className="mt-4 space-y-2.5" role="group" aria-label="Pilihan jawaban">
          {QUIZ.options.map((o, i) => {
            const isKey = i === QUIZ.answer;
            const isPicked = i === picked;
            return (
              <button
                key={o}
                type="button"
                disabled={done}
                onClick={() => setPicked(i)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-[14.5px] transition-colors disabled:cursor-default",
                  !done && "border-line bg-card hover:border-primary/60 hover:bg-primary-soft",
                  done && isKey && "border-success bg-success-soft",
                  done && isPicked && !isKey && "border-danger bg-danger-soft",
                  done && !isPicked && !isKey && "border-line bg-card opacity-60",
                )}
              >
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-raised text-[13px] font-bold text-muted", done && isKey && "bg-success text-card", done && isPicked && !isKey && "bg-danger-solid text-white")}>
                  {"ABCD"[i]}
                </span>
                <span className="min-w-0 flex-1">{o}</span>
                {done && isKey && <CircleCheck className="size-5 shrink-0 text-success" />}
                {done && isPicked && !isKey && <CircleX className="size-5 shrink-0 text-danger" />}
              </button>
            );
          })}
        </div>
        {!done && <p className="mt-3 text-center text-[13px] text-muted">Coba klik salah satu jawaban.</p>}
      </div>

      {done && (
        <div className={cn("fade-up rounded-2xl border-2 p-4", right ? "border-success/40 bg-success-soft" : "border-danger/40 bg-danger-soft")}>
          <p className={cn("flex items-center gap-2 font-bold", right ? "text-success" : "text-danger")}>
            {right ? <CircleCheck className="size-5" /> : <CircleX className="size-5" />}
            {right ? "Benar!" : "Belum tepat"}
          </p>
          {!right && (
            <p className="mt-1 text-[13.5px]">
              Jawaban benar: <b>B. {QUIZ.options[QUIZ.answer]}</b>
            </p>
          )}
          <p className="mt-1.5 text-[13.5px] leading-relaxed">{QUIZ.explanation}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={soft}>
              <BookOpen className="size-4" /> Baca Bab 2
            </span>
            <span className={soft}>
              <MessageCircleQuestion className="size-4" /> Tanya AI
            </span>
            <button type="button" onClick={() => setPicked(null)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muted transition-colors hover:text-primary">
              <RotateCw className="size-3.5" /> Coba lagi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Tanya AI ---------- */

function ChatPanel() {
  const [added, setAdded] = useState(false);
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-3xl rounded-br-lg bg-primary-soft px-4 py-2.5 text-[14.5px]">Kenapa kalau harga naik, pendapatan penjual bisa malah turun?</div>
      </div>
      <div className="flex gap-3">
        <MascotFace className="mt-0.5 size-8 shrink-0" />
        <div className="min-w-0 flex-1 text-[14.5px] leading-relaxed">
          <p>Karena pembeli bisa pergi. Ingat, pendapatan = harga × jumlah yang terjual.</p>
          <p className="mt-2.5">
            Ambil contoh tiket kereta yang elastis: harga naik 10%, tapi penumpang turun 20%. Kenaikan harganya kalah besar dibanding hilangnya penumpang, jadi total pendapatan justru turun.
          </p>
          <p className="mt-2.5 text-[13px] text-muted">Sumber: Bab 2 · Elastisitas harga permintaan</p>
          <button
            type="button"
            disabled={added}
            onClick={() => setAdded(true)}
            className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-line px-3 text-xs font-semibold text-muted transition-colors hover:border-primary/50 hover:text-primary disabled:border-transparent disabled:text-success"
          >
            {added ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
            {added ? "Ditambahkan ke catatan" : "Tambahkan ke catatan"}
          </button>
        </div>
      </div>
      <div className="mt-auto flex items-end gap-2 rounded-3xl border-2 border-line bg-paper py-1.5 pl-4 pr-1.5" aria-hidden>
        <span className="min-w-0 flex-1 truncate py-1.5 text-sm text-muted">Tanya apa saja tentang catatanmu…</span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
          <ArrowUp className="size-4" />
        </span>
      </div>
    </div>
  );
}
