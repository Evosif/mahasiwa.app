"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, Compass, GraduationCap, Heart, HeartHandshake, Lightbulb, MessageCircle, PencilLine, X, type LucideIcon } from "lucide-react";
import { Button, ErrorText, IconChip } from "@/components/ui";
import { Mascot } from "@/components/Mascot";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { CampusField } from "@/components/CampusField";
import {
  DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES,
} from "@/lib/onboarding";

type Answers = {
  name: string;
  university: string;
  universityCode: string;
  program: string;
  level: string;
  semester: string;
  field: string;
  goals: string[];
  examTypes: string[];
  struggles: string[];
  interests: string[];
  dailyMinutes: number;
  studyTime: string;
  styles: string[];
  tone: string;
};
type Multi = "goals" | "examTypes" | "struggles" | "interests" | "styles";

type StepKey =
  | "welcome" | "name" | "level" | "semester" | "field" | "goals" | "exam" | "struggles" | "interests" | "daily" | "time" | "styles" | "tone" | "plan";

/** Pertanyaan yang boleh dilewati (tombolnya jadi "Lewati" selama belum ada yang dipilih). */
const OPTIONAL: Partial<Record<StepKey, Multi>> = { exam: "examTypes", struggles: "struggles", interests: "interests" };

/**
 * Kenalan (onboarding) ala Duolingo: satu pertanyaan per layar, pilihan tunggal langsung lanjut. Jawabannya jadi profil
 * murid untuk semua fitur AI (`preferencesPrompt` di src/lib/onboarding.ts). `edit` = diubah dari Profil.
 */
export function Onboarding({ initial, edit, next: after }: { initial: Answers; edit: boolean; next?: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answers>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const college = HAS_SEMESTER.includes(a.level);
  const steps: StepKey[] = [
    ...(edit ? [] : (["welcome"] as StepKey[])),
    "name", "level",
    ...(college ? (["semester"] as StepKey[]) : []),
    "field", "goals", "exam", "struggles", "interests", "daily", "time", "styles", "tone", "plan",
  ];
  const step = steps[Math.min(i, steps.length - 1)];

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((s) => ({ ...s, [k]: v }));
  const toggle = (k: Multi, v: string) => setA((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));

  const valid: Record<StepKey, boolean> = {
    welcome: true,
    name: a.name.trim().length >= 2,
    level: !!a.level,
    semester: !!a.semester,
    field: !!a.field,
    goals: a.goals.length > 0,
    exam: true,
    struggles: true,
    interests: true,
    daily: a.dailyMinutes > 0,
    time: !!a.studyTime,
    styles: a.styles.length > 0,
    tone: !!a.tone,
    plan: true,
  };

  const next = () => setI((n) => n + 1);
  // Pilihan tunggal langsung lanjut, seperti Duolingo.
  const pick = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    set(k, v);
    setTimeout(next, 220);
  };

  async function finish() {
    setSaving(true);
    setError("");
    try {
      await api("/api/onboarding", { json: { ...a, semester: college ? a.semester : null } });
      router.replace(after ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const progress = (Math.min(i, steps.length - 1) / (steps.length - 1)) * 100;
  const first = a.name.trim().split(" ")[0] || "kamu";
  const optional = OPTIONAL[step];
  const skipping = !!optional && a[optional].length === 0;

  const bubble: Record<StepKey, string> = {
    welcome: "Hai! Aku teman belajarmu di mahasiswa.app.",
    name: "Jawab beberapa pertanyaan singkat dulu ya (±2 menit), biar caraku menjelaskan pas buat kamu. Pertama, aku panggil kamu siapa?",
    level: `Salam kenal, ${first}! Sekarang kamu di jenjang apa?`,
    semester: "Sekarang semester berapa?",
    field: "Kamu belajar di bidang apa?",
    goals: "Apa yang ingin kamu capai? Boleh pilih lebih dari satu.",
    exam: "Ujian di kampusmu biasanya bentuknya seperti apa? Pilih yang sering muncul, biar latihan soalnya mirip.",
    struggles: "Jujur aja, apa yang paling sering menghambat belajarmu? Aku akan menyesuaikan caraku menjelaskan.",
    interests: "Di luar kuliah, kamu suka apa? Sesekali aku pakai buat contoh biar lebih nyambung.",
    daily: "Berapa lama kamu mau belajar setiap hari?",
    time: "Kapan biasanya kamu paling enak belajar?",
    styles: "Kamu paling cepat paham kalau dijelaskan dengan cara apa? Pilih semua yang cocok.",
    tone: "Terakhir, kamu mau aku ngobrol dengan gaya seperti apa?",
    plan: `Mantap, ${first}! Ini rencana belajarmu.`,
  };

  return (
    <div className="app-glow flex min-h-dvh flex-col">
      {/* Header: kembali + progress */}
      <header className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-6">
        {i > 0 ? (
          <button onClick={() => setI(i - 1)} aria-label="Kembali" className="text-muted hover:text-ink pointer-coarse:min-h-[44px]">
            <ArrowLeft />
          </button>
        ) : edit ? null : (
          <span className="size-6" />
        )}
        {edit && i === 0 && (
          <button onClick={() => router.push("/profil")} aria-label="Batal" className="text-muted hover:text-ink pointer-coarse:min-h-[44px]">
            <X />
          </button>
        )}
        {step === "welcome" ? (
          <span className="flex-1" />
        ) : (
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        )}
      </header>

      <main key={step} className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-32 pt-8 animate-in">
        {/* Seperti Duolingo: sambutan & rencana = maskot besar di tengah dengan gelembung di atasnya; tiap pertanyaan =
            maskot kecil di kiri + gelembung. Adegan khusus onboarding: salam sambil memegang topi, mencatat jawaban di
            papan klip, lalu kalender rencana + jempol. */}
        {step === "welcome" || step === "plan" ? (
          <div className={cn("flex flex-col items-center text-center", step === "welcome" ? "my-auto pb-10" : "mb-6")}>
            <Bubble tail="down">{bubble[step]}</Bubble>
            <Mascot pose={step === "welcome" ? "greet" : "deal"} size="xl" className="mt-2" />
          </div>
        ) : (
          <div className="mb-8 flex items-end gap-2 sm:gap-3">
            <Mascot pose="note" size="md" className="-mb-1" />
            <Bubble tail="left">{bubble[step]}</Bubble>
          </div>
        )}

        {step === "name" && (
          <div className="space-y-4">
            <input
              autoFocus
              value={a.name}
              onChange={(e) => set("name", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && valid.name && next()}
              placeholder="Nama panggilan"
              maxLength={40}
              className="w-full rounded-2xl border border-line bg-card px-5 py-4 text-lg font-semibold outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <CampusField
              id="campus"
              name={a.university}
              code={a.universityCode}
              onChange={(university, universityCode) => setA((current) => ({ ...current, university, universityCode }))}
              placeholder="Cari kampus / tulis sekolah (opsional)"
              className="rounded-2xl py-3"
            />
            <div className="relative">
              <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                value={a.program}
                onChange={(e) => set("program", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && valid.name && next()}
                placeholder="Program studi / jurusan, misal Akuntansi (opsional)"
                maxLength={60}
                aria-label="Program studi atau jurusan"
                className="w-full rounded-2xl border border-line bg-card py-3 pl-10 pr-4 text-[16px] text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15 sm:text-sm"
              />
            </div>
            <p className="text-sm text-muted">Pilih kampus dari saran agar XP ikut peringkat kampus. Program studi membantu AI memilih contoh yang dekat dengan kuliahmu.</p>
          </div>
        )}

        {step === "level" && (
          <Options>
            {LEVELS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} selected={a.level === o.key} onClick={() => pick("level", o.key)} />
            ))}
          </Options>
        )}

        {step === "semester" && (
          <Options>
            {SEMESTERS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.semester === o.key} onClick={() => pick("semester", o.key)} />
            ))}
          </Options>
        )}

        {step === "field" && (
          <Options grid>
            {FIELDS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} selected={a.field === o.key} onClick={() => pick("field", o.key)} />
            ))}
          </Options>
        )}

        {step === "goals" && (
          <Options>
            {GOALS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} multi selected={a.goals.includes(o.key)} onClick={() => toggle("goals", o.key)} />
            ))}
          </Options>
        )}

        {step === "exam" && (
          <Options grid>
            {EXAM_TYPES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} multi selected={a.examTypes.includes(o.key)} onClick={() => toggle("examTypes", o.key)} />
            ))}
          </Options>
        )}

        {step === "struggles" && (
          <Options grid>
            {STRUGGLES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} multi selected={a.struggles.includes(o.key)} onClick={() => toggle("struggles", o.key)} />
            ))}
          </Options>
        )}

        {step === "interests" && (
          <div className="flex flex-wrap gap-2.5">
            {INTERESTS.map((o) => {
              const on = a.interests.includes(o.key);
              return (
                <button
                  key={o.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle("interests", o.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border border-b-4 bg-card px-4 py-2.5 text-[15px] font-semibold transition active:translate-y-0.5 active:border-b",
                    on ? "border-primary bg-primary-soft text-primary" : "border-line hover:bg-raised",
                  )}
                >
                  <span className="text-xl" aria-hidden>
                    {o.emoji}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
        )}

        {step === "daily" && (
          <Options>
            {DAILY.map((o) => (
              <Option
                key={o.minutes}
                emoji={o.emoji}
                label={o.label}
                desc={`${o.desc} · target ${o.xp} XP`}
                selected={a.dailyMinutes === o.minutes}
                onClick={() => pick("dailyMinutes", o.minutes)}
              />
            ))}
          </Options>
        )}

        {step === "time" && (
          <Options>
            {STUDY_TIMES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.studyTime === o.key} onClick={() => pick("studyTime", o.key)} />
            ))}
          </Options>
        )}

        {step === "styles" && (
          <Options>
            {STYLES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} multi selected={a.styles.includes(o.key)} onClick={() => toggle("styles", o.key)} />
            ))}
          </Options>
        )}

        {step === "tone" && (
          <Options>
            {TONES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.tone === o.key} onClick={() => pick("tone", o.key)} />
            ))}
          </Options>
        )}

        {step === "plan" && <Plan a={a} />}
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      </main>

      {/* Tombol bawah */}
      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-end gap-3 px-4 py-4">
          {optional && <p className="mr-auto hidden text-sm text-muted sm:block">Boleh dilewati</p>}
          <Button
            variant={skipping ? "secondary" : "primary"}
            size="lg"
            className="h-12 w-full text-base sm:w-60 pointer-coarse:h-12"
            disabled={!valid[step]}
            loading={saving}
            onClick={step === "plan" ? finish : next}
          >
            {step === "welcome" ? "Ayo mulai" : step === "plan" ? (edit ? "Simpan" : "Mulai belajar") : skipping ? "Lewati" : "Lanjut"}
          </Button>
        </div>
      </footer>
    </div>
  );
}

/** Gelembung bicara maskot; ekornya ke kiri (maskot di kiri) atau ke bawah (maskot di bawahnya). */
function Bubble({ children, tail }: { children: React.ReactNode; tail: "left" | "down" }) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border-2 border-line bg-card px-5 py-3.5 font-semibold leading-snug",
        tail === "down" ? "max-w-md text-[18px] sm:text-xl" : "text-[16px] sm:text-[17px]",
      )}
    >
      {children}
      <span
        aria-hidden
        className={cn(
          "absolute size-3.5 rotate-45 border-line bg-card",
          tail === "left" ? "-left-[9px] bottom-5 border-b-2 border-l-2" : "-bottom-[9px] left-1/2 -ml-[7px] border-b-2 border-r-2",
        )}
      />
    </div>
  );
}

function Options({ children, grid }: { children: React.ReactNode; grid?: boolean }) {
  return <div className={cn("grid gap-3", grid && "sm:grid-cols-2")}>{children}</div>;
}

function Option({
  emoji, label, desc, selected, multi, onClick,
}: { emoji: string; label: string; desc?: string; selected: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={multi ? selected : undefined}
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-b-4 bg-card px-5 py-4 text-left transition active:translate-y-0.5 active:border-b",
        selected ? "border-primary bg-primary-soft" : "border-line hover:bg-raised",
      )}
    >
      <span className="text-3xl" aria-hidden>
        {emoji}
      </span>
      <span className="flex-1">
        <span className="block font-bold">{label}</span>
        {desc && <span className="block text-sm text-muted">{desc}</span>}
      </span>
      {multi && (
        <span className={cn("grid size-6 shrink-0 place-items-center rounded-md border-2 border-line", selected && "border-primary bg-primary text-on-primary")}>
          {selected && <Check className="size-4" />}
        </span>
      )}
    </button>
  );
}

const labels = (list: readonly { key: string; label: string }[], keys: string[]) =>
  keys.map((k) => list.find((x) => x.key === k)?.label).filter(Boolean).join(", ");

type Row = { icon: LucideIcon; tone: "primary" | "info" | "success" | "accent" | "sun" | "muted"; title: string; value: string };

/** Ringkasan akhir: target harian sebagai kartu utama, lalu cara AI menyesuaikan diri (gaya kartu aplikasi, bukan daftar emoji). */
function Plan({ a }: { a: Answers }) {
  const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
  const time = STUDY_TIMES.find((t) => t.key === a.studyTime);
  const rows: Row[] = [
    { icon: Compass, tone: "primary", title: "Fokus belajarmu", value: labels(GOALS, a.goals) },
    { icon: Lightbulb, tone: "info", title: "Cara AI menjelaskan", value: labels(STYLES, a.styles) },
    ...(a.examTypes.length ? [{ icon: PencilLine, tone: "success" as const, title: "Latihan soal dibuat mirip ujianmu", value: labels(EXAM_TYPES, a.examTypes) }] : []),
    ...(a.struggles.length ? [{ icon: HeartHandshake, tone: "accent" as const, title: "Yang akan kubantu", value: labels(STRUGGLES, a.struggles) }] : []),
    ...(a.interests.length ? [{ icon: Heart, tone: "sun" as const, title: "Contoh sesekali dari minatmu", value: labels(INTERESTS, a.interests) }] : []),
    { icon: MessageCircle, tone: "muted", title: "Gaya bahasa", value: TONES.find((t) => t.key === a.tone)?.label ?? "–" },
  ];
  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <section className="rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted">Target harian</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <p className="font-display text-[30px] font-bold leading-none tabular-nums">
            {daily?.minutes ?? "–"} <span className="text-base font-semibold text-muted">menit / hari</span>
          </p>
          {daily && <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-bold text-primary">{daily.xp} XP</span>}
        </div>
        {time && (
          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
            <Clock className="size-4" strokeWidth={1.8} /> Biasanya belajar {time.label.toLowerCase()} ({time.desc})
          </p>
        )}
      </section>
      <section className="rounded-3xl border-2 border-line bg-card px-5 py-1.5 sm:px-6">
        <ul className="divide-y-2 divide-line">
          {rows.map((r) => (
            <li key={r.title} className="flex items-start gap-3.5 py-3.5">
              <IconChip tone={r.tone} className="size-10">
                <r.icon className="size-5" strokeWidth={1.8} />
              </IconChip>
              <div className="min-w-0 pt-0.5">
                <p className="text-[13px] font-semibold text-muted">{r.title}</p>
                <p className="font-semibold leading-snug">{r.value}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-center text-sm text-muted">Catatan bab, Chat AI, kuis, dan latihan soal menyesuaikan pilihanmu. Bisa diubah kapan saja di Profil.</p>
    </div>
  );
}
