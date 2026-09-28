"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, X } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { CampusField } from "@/components/CampusField";
import { DAILY, FIELDS, GOALS, LEVELS, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";

type Answers = {
  name: string;
  university: string;
  universityCode: string;
  level: string;
  field: string;
  goals: string[];
  dailyMinutes: number;
  studyTime: string;
  styles: string[];
  tone: string;
};

type StepKey = "welcome" | "name" | "level" | "field" | "goals" | "daily" | "time" | "styles" | "tone" | "plan";

export function Onboarding({ initial, edit, next: after }: { initial: Answers; edit: boolean; next?: string }) {
  const router = useRouter();
  const steps: StepKey[] = [
    ...(edit ? [] : (["welcome"] as StepKey[])),
    "name", "level", "field", "goals", "daily", "time", "styles", "tone", "plan",
  ];
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answers>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const step = steps[i];

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((s) => ({ ...s, [k]: v }));
  const toggle = (k: "goals" | "styles", v: string) =>
    setA((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));

  const valid: Record<StepKey, boolean> = {
    welcome: true,
    name: a.name.trim().length >= 2,
    level: !!a.level,
    field: !!a.field,
    goals: a.goals.length > 0,
    daily: a.dailyMinutes > 0,
    time: !!a.studyTime,
    styles: a.styles.length > 0,
    tone: !!a.tone,
    plan: true,
  };

  const next = () => setI((n) => Math.min(n + 1, steps.length - 1));
  // Pilihan tunggal langsung lanjut, seperti Duolingo.
  const pick = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    set(k, v);
    setTimeout(next, 220);
  };

  async function finish() {
    setSaving(true);
    setError("");
    try {
      await api("/api/onboarding", { json: a });
      router.replace(after ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const progress = (i / (steps.length - 1)) * 100;
  const first = a.name.trim().split(" ")[0] || "kamu";

  const bubble: Record<StepKey, string> = {
    welcome: "Hai! Aku Maha 🦉, teman belajarmu. Jawab beberapa pertanyaan singkat ya, biar aku bisa menjelaskan dengan cara yang paling cocok buat kamu.",
    name: "Pertama, aku panggil kamu siapa?",
    level: `Salam kenal, ${first}! Sekarang kamu di jenjang apa?`,
    field: "Kamu belajar di bidang apa?",
    goals: "Apa yang ingin kamu capai? Boleh pilih lebih dari satu.",
    daily: "Berapa lama kamu mau belajar setiap hari?",
    time: "Kapan biasanya kamu paling enak belajar?",
    styles: "Kamu paling cepat paham kalau dijelaskan dengan cara apa? Pilih semua yang cocok.",
    tone: "Terakhir, kamu mau aku ngobrol dengan gaya seperti apa?",
    plan: `Mantap, ${first}! Ini rencana belajarmu 🎉`,
  };

  return (
    <div className="app-glow flex min-h-dvh flex-col">
      {/* Header: kembali + progress */}
      <header className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-6">
        {i > 0 ? (
          <button onClick={() => setI(i - 1)} aria-label="Kembali" className="text-muted hover:text-ink">
            <ArrowLeft />
          </button>
        ) : edit ? null : (
          <span className="size-6" />
        )}
        {edit && i === 0 && (
          <button onClick={() => router.push("/dashboard")} aria-label="Batal" className="text-muted hover:text-ink">
            <X />
          </button>
        )}
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <main key={step} className="mx-auto w-full max-w-2xl flex-1 px-4 pb-32 pt-8 animate-in">
        {/* Maskot + gelembung */}
        <div className="mb-8 flex items-end gap-3">
          <div className={cn("grid shrink-0 place-items-center rounded-full bg-primary-soft", step === "welcome" || step === "plan" ? "size-24 text-6xl" : "size-16 text-4xl")}>
            🦉
          </div>
          <div className="relative rounded-2xl border border-line bg-card px-5 py-3.5 text-[17px] font-medium">
            <span className="absolute -left-[7px] bottom-4 size-3 rotate-45 border-b border-l border-line bg-card" />
            {bubble[step]}
          </div>
        </div>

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
            <p className="text-sm text-muted">Bisa pakai singkatan seperti UI atau UGM. Pilih saran agar XP ikut peringkat kampus.</p>
          </div>
        )}

        {step === "level" && (
          <Options>
            {LEVELS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} selected={a.level === o.key} onClick={() => pick("level", o.key)} />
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
        <div className="mt-4"><ErrorText>{error}</ErrorText></div>
      </main>

      {/* Tombol bawah */}
      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl justify-end px-4 py-4">
          <Button
            className="w-full rounded-2xl py-3.5 text-base sm:w-56"
            disabled={!valid[step]}
            loading={saving}
            onClick={step === "plan" ? finish : next}
          >
            {step === "welcome" ? "Ayo mulai" : step === "plan" ? (edit ? "Simpan" : "Mulai belajar") : "Lanjut"}
          </Button>
        </div>
      </footer>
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
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-b-4 bg-card px-5 py-4 text-left transition active:translate-y-0.5 active:border-b",
        selected ? "border-primary bg-primary-soft" : "border-line hover:bg-raised",
      )}
    >
      <span className="text-3xl">{emoji}</span>
      <span className="flex-1">
        <span className="block font-bold">{label}</span>
        {desc && <span className="block text-sm text-muted">{desc}</span>}
      </span>
      {multi && (
        <span className={cn("grid size-6 place-items-center rounded-md border-2 border-line", selected && "border-primary bg-primary text-on-primary")}>
          {selected && <Check className="size-4" />}
        </span>
      )}
    </button>
  );
}

function Plan({ a }: { a: Answers }) {
  const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
  const time = STUDY_TIMES.find((t) => t.key === a.studyTime);
  const rows = [
    { emoji: "🎯", title: "Target harian", value: `${daily?.desc} · ${daily?.xp} XP / hari` },
    { emoji: time?.emoji ?? "⏰", title: "Waktu belajar", value: `${time?.label} (${time?.desc})` },
    { emoji: "🧭", title: "Fokus", value: a.goals.map((g) => GOALS.find((x) => x.key === g)?.label).join(", ") },
    { emoji: "🧠", title: "Cara AI menjelaskan", value: a.styles.map((s) => STYLES.find((x) => x.key === s)?.label).join(", ") },
    { emoji: "💬", title: "Gaya bahasa", value: TONES.find((t) => t.key === a.tone)?.label },
  ];
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.title} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
          <span className="text-2xl">{r.emoji}</span>
          <div>
            <p className="text-sm font-bold text-muted">{r.title}</p>
            <p className="font-semibold">{r.value}</p>
          </div>
        </div>
      ))}
      <p className="pt-2 text-sm text-muted">
        Catatan bab, AI Tutor, dan latihan soal akan menyesuaikan dengan pilihanmu. Kamu bisa mengubahnya kapan saja.
      </p>
    </div>
  );
}
