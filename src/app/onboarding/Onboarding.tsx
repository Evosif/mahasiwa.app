"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, X } from "lucide-react";
import { Button, CountUp, ErrorText, popupField, popupLabel } from "@/components/ui";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { MahaRig } from "@/components/MahaRig";
import { PageBand } from "@/components/PageBand";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { CampusField } from "@/components/CampusField";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import {
  DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES,
} from "@/lib/onboarding";
import { answersBody, clearDraft, guestId, loadDraft, resetGuestId, saveDraft, trackGuest, type Answers, type StepKey } from "@/lib/onboarding-draft";
import { ChoiceChip, ChoiceRow, Chips, NumberTile, ToneCard } from "./Choices";
import { MahaAvatar } from "./MahaAvatar";

type Multi = "goals" | "examTypes" | "struggles" | "interests" | "styles";

/** Pertanyaan yang boleh dilewati (tombolnya jadi "Lewati" selama belum ada yang dipilih). */
const OPTIONAL: Partial<Record<StepKey, Multi>> = { exam: "examTypes", struggles: "struggles", interests: "interests" };

/** Layar pilihan jawaban: Enter = Lanjut (layar ketik/akun menangani Enter sendiri). */
const CHOICE_STEPS: readonly StepKey[] = ["level", "semester", "field", "goals", "exam", "struggles", "interests", "daily", "time", "styles", "tone"];

/** Tamu menutup dengan layar "account" (buat akun); pengguna yang sudah masuk berhenti di "plan". */
function stepsFor(a: Answers, edit: boolean, guest: boolean): StepKey[] {
  return [
    ...(edit ? [] : (["welcome"] as StepKey[])),
    "name", "level",
    ...(HAS_SEMESTER.includes(a.level) ? (["semester"] as StepKey[]) : []),
    "field", "goals", "exam", "struggles", "interests", "daily", "time", "styles", "tone", "plan",
    ...(guest ? (["account"] as StepKey[]) : []),
  ];
}

/**
 * Kenalan (onboarding) ala Duolingo, redesign 2026-12-20 (Maha v7, kartu pilihan flat tanpa emoji): sambutan = panel
 * jingga sepenuh layar dengan Maha menyapa; tiap pertanyaan = "foto profil" Maha + gelembung; rencana = pita jingga
 * dengan Maha memeluk kalender. Satu pertanyaan per layar; memilih jawaban tidak otomatis pindah layar (pengguna menekan Lanjut). Jawabannya jadi profil
 * murid untuk semua fitur AI (`preferencesPrompt` di src/lib/onboarding.ts). `edit` = diubah dari Profil.
 * `guest` = belum punya akun (mis. dari tautan Instagram): jawaban disimpan sementara di perangkat (`onboarding-draft.ts`),
 * lalu akun dibuat di layar terakhir dan jawabannya dikirim ke server.
 * `google` = tombol "Lanjutkan dengan Google" tersedia di layar akun (akun Google → kembali ke /onboarding sebagai pengguna
 * masuk, draf di perangkat tetap dipakai). `notice` = galat dari perjalanan ke Google yang gagal.
 */
export function Onboarding({ initial, edit, guest = false, next: after, google = false, notice = "" }: { initial: Answers; edit: boolean; guest?: boolean; next?: string; google?: boolean; notice?: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<"next" | "back">("next"); // arah pindah layar (animasi masuk dari kanan/kiri)
  const [a, setA] = useState<Answers>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(notice);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [restored, setRestored] = useState(edit); // draf sudah dibaca (mode ubah tidak memakai draf)
  const settled = useRef(false); // sudah tersimpan/berpindah halaman: jangan tulis draf lagi
  const steps = stepsFor(a, edit, guest);
  const step = steps[Math.min(i, steps.length - 1)];

  // Lanjutkan dari draf (refresh, browser Instagram tertutup, atau kembali dari halaman Masuk). localStorage baru bisa
  // dibaca setelah hydration (server tidak punya draf), jadi state diisi di sini, bukan di nilai awal useState.
  useEffect(() => {
    if (edit) return;
    const draft = loadDraft();
    if (draft) {
      const list = stepsFor(draft.a, false, guest);
      const at = list.indexOf((draft.step === "account" && !guest ? "plan" : draft.step) as StepKey);
      /* eslint-disable react-hooks/set-state-in-effect */
      setA(draft.a);
      setI(Math.max(at, 0));
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    setRestored(true);
  }, [edit, guest]);

  useEffect(() => {
    if (edit || !restored || settled.current) return;
    // Membuka sambutan saja tidak membuat draf (belum ada jawaban). Draf yang sudah ada tetap diperbarui, supaya refresh
    // setelah kembali ke sambutan tidak melompat lagi ke pertanyaan terakhir.
    if (i === 0 && !loadDraft()) return;
    saveDraft(a, step);
  }, [a, step, i, edit, restored]);

  // Layar baru selalu mulai dari atas: layar sebelumnya bisa tertinggal tergulir (mis. daftar minat yang panjang).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  // Analisa admin (/admin/onboarding): tamu dilaporkan tiap pindah layar (langsung) dan tiap jawaban berubah (ditunda
  // 1,5 dtk supaya ketikan nama tidak dikirim per huruf). Pengguna yang sudah masuk tidak dilacak di sini.
  const tracking = guest && !edit && restored;
  const latest = useRef({ a, step });
  useEffect(() => {
    latest.current = { a, step };
  });
  const sent = useRef("");
  const report = useCallback((event: "open" | "step") => {
    const { a: answers, step: current } = latest.current;
    const snapshot = current + JSON.stringify(answers);
    if (event === "step" && snapshot === sent.current) return;
    sent.current = snapshot;
    trackGuest(event, { step: current, answers });
  }, []);
  const opened = useRef(false);
  useEffect(() => {
    if (!tracking || settled.current) return;
    report(opened.current ? "step" : "open");
    opened.current = true;
  }, [tracking, step, report]);
  useEffect(() => {
    if (!tracking || settled.current) return;
    const timer = setTimeout(() => report("step"), 1500);
    return () => clearTimeout(timer);
  }, [tracking, a, report]);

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
    account: /^\S+@\S+\.\S+$/.test(email.trim()) && password.length >= 8 && confirm.length > 0,
  };


  // Desktop: di layar pilihan, Enter = Lanjut. Enter saat fokus di tombol/tautan/isi teks tidak diganggu (itu memakai Enter sendiri).
  const enterOk = CHOICE_STEPS.includes(step) && valid[step];
  useEffect(() => {
    if (!enterOk) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !(e.target instanceof HTMLElement) || ["BUTTON", "INPUT", "TEXTAREA", "A"].includes(e.target.tagName)) return;
      setDir("next");
      setI((n) => n + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enterOk, step]);

  async function finish() {
    setSaving(true);
    setError("");
    try {
      // Kenalan tamu yang mendaftar lewat Google selesai di sini (bukan di layar akun): `gid` menautkan catatan tamunya
      const gid = !edit && loadDraft() ? guestId() : undefined;
      await api("/api/onboarding", { json: { ...answersBody(a), gid } });
      settled.current = true;
      clearDraft();
      if (gid) resetGuestId();
      // Diubah dari Profil → kembali ke Profil
      router.replace(after ?? (edit ? "/profil" : "/dashboard"));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  /** Tamu: buat akun, lalu kirim jawaban kenalan ke akun barunya. */
  async function createAccount() {
    // Email belum diverifikasi saat daftar, jadi salah ketik kata sandi = akun terkunci; minta diketik dua kali
    if (password !== confirm) return setError("Ulangi kata sandi dengan sama persis.");
    setSaving(true);
    setError("");
    trackGuest("account-attempt", { step: "account" });
    try {
      await api("/api/auth/register", { json: { email, password } });
    } catch (err) {
      trackGuest("account-error", { error: (err as Error).message });
      setError((err as Error).message);
      setSaving(false);
      return;
    }
    // Akun sudah jadi. Bila jawabannya gagal tersimpan, lanjutkan di halaman kenalan (draf tetap ada, kini dengan sesi).
    // `gid` menautkan catatan tamu ini (analisa admin) ke akun barunya.
    const saved = await api("/api/onboarding", { json: { ...answersBody(a), gid: guestId() } }).then(() => true, () => false);
    settled.current = true;
    if (saved) {
      clearDraft();
      resetGuestId();
    }
    router.replace(saved ? (after ?? "/dashboard") : after ? `/onboarding?next=${encodeURIComponent(after)}` : "/onboarding");
    router.refresh();
  }

  const progress = (Math.min(i, steps.length - 1) / (steps.length - 1)) * 100;
  const first = a.name.trim().split(" ")[0] || "kamu";
  const optional = OPTIONAL[step];
  const skipping = !!optional && a[optional].length === 0;

  // Pertanyaan Maha: judul tegas + satu baris keterangan redup (dulu satu gelembung panjang).
  const ask: Record<Exclude<StepKey, "welcome" | "plan">, { title: string; hint?: string }> = {
    name: { title: "Aku panggil kamu siapa?" },
    level: { title: `Salam kenal, ${first}! Sekarang kamu di jenjang apa?` },
    semester: { title: "Sekarang semester berapa?" },
    field: { title: "Kamu belajar di bidang apa?", hint: "Contoh di catatanmu menyesuaikan bidang ini." },
    goals: { title: "Apa yang ingin kamu capai?", hint: "Boleh pilih lebih dari satu." },
    exam: { title: "Ujian di kampusmu biasanya seperti apa?", hint: "Biar latihan soalnya mirip. Boleh dilewati." },
    struggles: { title: "Apa yang paling sering menghambat belajarmu?", hint: "Aku akan menyesuaikan caraku menjelaskan." },
    interests: { title: "Di luar kuliah, kamu suka apa?", hint: "Sesekali aku pakai buat contoh, biar lebih nyambung." },
    daily: { title: "Mau belajar berapa lama tiap hari?", hint: "Bisa diubah kapan saja." },
    time: { title: "Kapan biasanya kamu paling enak belajar?" },
    styles: { title: "Kamu paling cepat paham kalau dijelaskan seperti apa?", hint: "Pilih semua yang cocok." },
    tone: { title: "Terakhir, mau aku ngobrol dengan gaya apa?" },
    account: { title: `Tinggal satu langkah, ${first}!`, hint: "Buat akun gratis supaya rencana belajarmu tersimpan." },
  };

  const go = (to: number, d: "next" | "back") => {
    setDir(d);
    setI(to);
  };

  const enter = dir === "back" ? "step-in-left" : "step-in-right";

  // Tombol bawah (sama di semua layar, termasuk sambutan: aksi utama selalu di jangkauan jempol)
  const footer = (
    <footer className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-card">
      <div className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-4 py-3.5 sm:px-6 sm:py-5">
        {optional && <p className="mr-auto hidden text-sm text-muted sm:block">Boleh dilewati</p>}
        <Button
          variant={skipping ? "secondary" : "primary"}
          size="lg"
          className={cn("h-12 w-full text-base sm:w-auto sm:min-w-44 sm:px-10 pointer-coarse:h-12", skipping && "border-2")}
          disabled={!valid[step]}
          loading={saving}
          type={step === "account" ? "submit" : "button"}
          form={step === "account" ? "account-form" : undefined}
          onClick={step === "account" ? undefined : step === "plan" && !guest ? finish : () => go(i + 1, "next")}
        >
          {step === "welcome"
            ? "Ayo mulai"
            : step === "account"
              ? "Buat akun & mulai belajar"
              : step === "plan" && !guest
                ? edit ? "Simpan" : "Mulai belajar"
                : skipping ? "Lewati" : "Lanjut"}
        </Button>
      </div>
    </footer>
  );

  // Sambutan: kartu jingga (seperti pita Dashboard) dengan Maha menyapa naik dari tepi bawahnya, lalu satu judul dan
  // satu kalimat. Ukurannya sama di HP & desktop (versi panel jingga sepenuh layar dinilai pemilik kebesaran; "Hai,
  // aku Maha!" dinilai klise).
  if (step === "welcome") {
    return (
      <div className="flex min-h-dvh flex-col bg-paper">
        <header className="mx-auto flex h-16 w-full max-w-5xl shrink-0 items-center justify-end px-3 sm:h-20 sm:px-6">
          {guest && (
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:min-h-[44px] pointer-coarse:py-3">
              Sudah punya akun? Masuk
            </Link>
          )}
        </header>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-32">
          <div className="fade-up relative h-[220px] overflow-hidden rounded-[28px] bg-primary text-on-primary sm:h-[236px]">
            <div aria-hidden className="pointer-events-none absolute -bottom-1 left-1/2 w-[250px] -translate-x-1/2 sm:w-[266px]">
              {/* titik tengah wajah di viewBox closeup "0 12 196 158": (102, 105) → (0,52; 0,59) */}
              <MahaRig pose="wave" className="block w-full" follow={{ x: 0.52, y: 0.59 }} />
            </div>
          </div>
          <h1 className="mt-7 text-balance text-center font-display text-[26px] font-bold leading-tight text-ink sm:text-[30px]">Ceritain dulu tentang kamu, ya.</h1>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-center text-[15px] leading-relaxed text-muted">
            Beberapa pertanyaan singkat, biar catatan, contoh, dan latihan soalnya menyesuaikan cara belajarmu.
          </p>
        </main>
        {footer}
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {/* Susunan Duolingo: baris atas & bilah bawah lebih lebar (max-w-5xl) daripada kolom isi (max-w-2xl) */}
      <header className="mx-auto flex w-full max-w-5xl shrink-0 items-center gap-2 px-3 pt-4 sm:gap-3 sm:px-6 sm:pt-7">
        {/* Kembali; di layar pertama saat diubah dari Profil = batal */}
        <button
          type="button"
          onClick={() => (i > 0 ? go(i - 1, "back") : router.push("/profil"))}
          aria-label={i > 0 ? "Kembali" : "Batal"}
          className="press grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
        >
          {i > 0 ? <ArrowLeft className="size-6" strokeWidth={2.4} /> : <X className="size-6" strokeWidth={2.4} />}
        </button>
        <div
          role="progressbar"
          aria-label="Kemajuan kenalan"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-4 flex-1 overflow-hidden rounded-full bg-raised"
        >
          <div className="meter-fill relative h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${Math.max(progress, 4)}%` }} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-36 pt-6 sm:pt-10">
        {step === "plan" ? (
          <div key={step} className={enter}>
            <PageBand pose="plan" title={`Rencanamu siap, ${first}!`} description="Catatan, contoh, dan latihan soal menyesuaikan jawabanmu." />
            <Plan a={a} />
          </div>
        ) : (
          <>
            {/* Maha bertanya: "foto profil" Maha (tidak dipasang ulang antar-pertanyaan, mengangguk tiap berganti) + gelembung */}
            <div className="flex items-end gap-2.5 sm:gap-4">
              <MahaAvatar cue={step} className="-mb-1 w-[72px] sm:w-[92px]" />
              <div key={step} className={cn(enter, "mb-3 min-w-0 flex-1 rounded-[22px] rounded-bl-[6px] border-2 border-line bg-card px-4 py-3 sm:mb-4 sm:px-5 sm:py-3.5")}>
                <h1 className="text-balance font-display text-[17.5px] font-bold leading-snug text-ink sm:text-[19px]">{ask[step].title}</h1>
                {ask[step].hint && <p className="mt-0.5 text-[13.5px] leading-snug text-muted sm:text-[14px]">{ask[step].hint}</p>}
              </div>
            </div>
            <div key={`${step}-body`} className={cn(enter, "mt-7 sm:mt-8")}>
              {body()}
            </div>
          </>
        )}
        {error && (
          <div className="mt-4">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
      </main>

      {footer}
    </div>
  );

  /** Isi layar pertanyaan (pilihan jawaban / isian). */
  function body() {
    switch (step) {
      case "name":
        return (
          <div className="space-y-5">
            <label className="block">
              <span className={popupLabel}>Nama panggilan</span>
              <input
                autoFocus
                value={a.name}
                onChange={(e) => set("name", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && valid.name && go(i + 1, "next")}
                placeholder="Misal: Dinda"
                maxLength={40}
                name="nickname"
                autoComplete="nickname"
                className={cn(FIELD, "h-14 text-[18px]! font-semibold placeholder:font-normal")}
              />
            </label>
            <div>
              <span className="flex items-baseline justify-between gap-3">
                <label htmlFor="campus" className={popupLabel}>Kampus</label>
                <span className="text-[12px] text-muted">opsional</span>
              </span>
              <CampusField
                id="campus"
                big
                name={a.university}
                code={a.universityCode}
                onChange={(university, universityCode) => setA((current) => ({ ...current, university, universityCode }))}
                placeholder="Cari kampus atau tulis sekolah"
              />
              <p className="mt-1.5 text-[13px] text-muted">Pilih dari saran supaya XP-mu ikut peringkat kampus.</p>
            </div>
            <div>
              <span className="flex items-baseline justify-between gap-3">
                <label htmlFor="program" className={popupLabel}>Program studi</label>
                <span className="text-[12px] text-muted">opsional</span>
              </span>
              <input
                id="program"
                value={a.program}
                onChange={(e) => set("program", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && valid.name && go(i + 1, "next")}
                placeholder="Misal: Akuntansi"
                maxLength={60}
                name="program-studi"
                autoComplete="off"
                className={FIELD}
              />
              <p className="mt-1.5 text-[13px] text-muted">Membantu memilih contoh yang dekat dengan kuliahmu.</p>
            </div>
          </div>
        );
      case "level":
        return (
          <div role="radiogroup" aria-label="Jenjang" className="grid gap-3">
            {LEVELS.map((o) => (
              <ChoiceRow key={o.key} label={o.label} on={a.level === o.key} onClick={() => set("level", o.key)} />
            ))}
          </div>
        );
      case "semester":
        return (
          <div role="radiogroup" aria-label="Semester" className="grid grid-cols-2 gap-3">
            {SEMESTERS.map((o) => (
              <NumberTile
                key={o.key}
                kicker="Semester"
                value={o.label.replace("Semester ", "").replace(" ke atas", "+")}
                desc={o.desc}
                on={a.semester === o.key}
                onClick={() => set("semester", o.key)}
              />
            ))}
          </div>
        );
      case "field":
        return (
          <div role="radiogroup" aria-label="Bidang" className="flex flex-wrap gap-2.5">
            {FIELDS.map((o) => (
              <ChoiceChip key={o.key} label={o.label} on={a.field === o.key} onClick={() => set("field", o.key)} />
            ))}
          </div>
        );
      case "goals":
        return (
          <Chips label="Tujuan">
            {GOALS.map((o) => (
              <ChoiceChip key={o.key} label={o.label} multi on={a.goals.includes(o.key)} onClick={() => toggle("goals", o.key)} />
            ))}
          </Chips>
        );
      case "exam":
        return (
          <Chips label="Bentuk ujian">
            {EXAM_TYPES.map((o) => (
              <ChoiceChip key={o.key} label={o.label} multi on={a.examTypes.includes(o.key)} onClick={() => toggle("examTypes", o.key)} />
            ))}
          </Chips>
        );
      case "struggles":
        return (
          <Chips label="Hambatan belajar">
            {STRUGGLES.map((o) => (
              <ChoiceChip key={o.key} label={o.label} multi on={a.struggles.includes(o.key)} onClick={() => toggle("struggles", o.key)} />
            ))}
          </Chips>
        );
      case "interests":
        return (
          <Chips label="Minat">
            {INTERESTS.map((o) => (
              <ChoiceChip key={o.key} label={o.label} multi on={a.interests.includes(o.key)} onClick={() => toggle("interests", o.key)} />
            ))}
          </Chips>
        );
      case "daily":
        return (
          <div role="radiogroup" aria-label="Target harian" className="grid gap-3">
            {DAILY.map((o) => {
              const on = a.dailyMinutes === o.minutes;
              return (
                <ChoiceRow
                  key={o.minutes}
                  icon={
                    <span className={cn("flex size-12 flex-col items-center justify-center rounded-xl leading-none transition-colors", on ? "bg-primary-soft text-primary" : "bg-raised text-ink")}>
                      <span className="tabular font-display text-[18px] font-bold">{o.minutes}</span>
                      <span className="mt-0.5 text-[10.5px] font-semibold text-muted">menit</span>
                    </span>
                  }
                  label={o.label}
                  desc={`Target ${o.xp} XP sehari`}
                  on={on}
                  onClick={() => set("dailyMinutes", o.minutes)}
                />
              );
            })}
          </div>
        );
      case "time":
        return (
          <div role="radiogroup" aria-label="Waktu belajar" className="grid gap-3">
            {STUDY_TIMES.map((o) => (
              <ChoiceRow
                key={o.key}
                icon={<FlatIcon name={o.key} className="size-9" />}
                label={o.label}
                desc={o.desc.replace(" – ", "–")}
                on={a.studyTime === o.key}
                onClick={() => set("studyTime", o.key)}
              />
            ))}
          </div>
        );
      case "styles":
        return (
          <div className="grid gap-3">
            {STYLES.map((o) => (
              <ChoiceRow key={o.key} label={o.label} multi on={a.styles.includes(o.key)} onClick={() => toggle("styles", o.key)} />
            ))}
          </div>
        );
      case "tone":
        return (
          <div role="radiogroup" aria-label="Gaya bahasa" className="grid gap-3">
            {TONES.map((o) => (
              <ToneCard key={o.key} label={o.label} sample={o.desc.replace(/"/g, "")} on={a.tone === o.key} onClick={() => set("tone", o.key)} />
            ))}
          </div>
        );
      case "account":
        return (
          <form
            id="account-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (valid.account && !saving) createAccount();
            }}
            className="space-y-4"
          >
            {google && (
              <>
                <GoogleButton from="/onboarding" next={after} />
                <OrDivider>atau daftar dengan email</OrDivider>
              </>
            )}
            <label className="block">
              <span className={popupLabel}>Email</span>
              <input autoFocus={!google} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoComplete="email" required className={FIELD} />
            </label>
            <label className="block">
              <span className={popupLabel}>Kata sandi</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" minLength={8} required className={FIELD} />
            </label>
            <label className="block">
              <span className={popupLabel}>Ulangi kata sandi</span>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Ketik sekali lagi" autoComplete="new-password" required className={FIELD} />
            </label>
            <p className="pt-1 text-[13px] leading-relaxed text-muted">
              Dengan mendaftar, kamu menyetujui{" "}
              <Link href="/ketentuan" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:underline">Ketentuan Layanan</Link> dan{" "}
              <Link href="/privasi" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:underline">Kebijakan Privasi</Link>.
              {" "}Sudah punya akun?{" "}
              <Link href="/login" className="font-semibold text-primary hover:underline">Masuk</Link>
            </p>
          </form>
        );
      default:
        return null;
    }
  }
}

/** Kolom isian Kenalan: seperti kolom popup (48px, sudut 2xl, tepi 2px), di atas kartu putih karena latarnya `paper`. */
const FIELD = cn(popupField.replace("bg-paper", "bg-card"), "sm:text-[15px]");

/**
 * Ringkasan rencana di bawah pita jingga (pose Maha `plan`: memeluk kalender): tiga angka target ala "Overview"
 * Duolingo (ikon flat + angka besar + label redup) dalam satu kartu, lalu satu kalimat. Tanpa daftar rekap, pengguna
 * baru saja menjawab semuanya layar demi layar.
 */
function Plan({ a }: { a: Answers }) {
  const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
  const time = STUDY_TIMES.find((t) => t.key === a.studyTime);
  const cells: { icon: FlatIconName; value: React.ReactNode; label: string }[] = [
    { icon: "target", value: daily ? <CountUp value={daily.minutes} /> : "–", label: "menit / hari" },
    { icon: "bolt", value: daily ? <CountUp value={daily.xp} delay={40} /> : "–", label: "XP / hari" },
    { icon: time?.key ?? "siang", value: time?.label ?? "–", label: time?.desc.replace(" – ", "–") ?? "waktu belajar" },
  ];
  return (
    <>
      <div className="pop-in grid grid-cols-3 rounded-3xl border-2 border-line bg-card px-1 py-5 sm:py-6">
        {cells.map((c, n) => (
          <div key={n} className="flex flex-col items-center px-1 text-center">
            <FlatIcon name={c.icon} className="size-9 sm:size-10" />
            <p className="tabular mt-2.5 font-display text-[24px] font-bold leading-none text-ink sm:text-[30px]">{c.value}</p>
            <p className="mt-1.5 text-[12px] font-semibold leading-tight text-muted sm:text-[13px]">{c.label}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-[13.5px] text-muted">Bisa diubah kapan saja di Profil.</p>
    </>
  );
}
