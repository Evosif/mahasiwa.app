"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, X } from "lucide-react";
import { Button, CountUp, ErrorText, popupField, popupLabel } from "@/components/ui";
import { FlatIcon } from "@/components/FlatIcon";
import { MahaRig } from "@/components/MahaRig";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { CampusField } from "@/components/CampusField";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import {
  DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES,
} from "@/lib/onboarding";
import { answersBody, clearDraft, guestId, loadDraft, resetGuestId, saveDraft, trackGuest, type Answers, type StepKey } from "@/lib/onboarding-draft";
import { ChoiceChip, ChoiceRow, Chips, DailyDial, NumberTile, TimeSlider, ToneCard } from "./Choices";
import { PosterHead } from "./PosterHead";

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

  // Pertanyaan = judul poster (kapital tebal, pendek) + sapaan kecil di atasnya + satu baris keterangan di bawah poster.
  const ask: Record<Exclude<StepKey, "welcome" | "plan">, { title: string; kicker?: string; hint?: string }> = {
    name: { title: "Siapa nama panggilanmu?" },
    level: { kicker: `Salam kenal, ${first}!`, title: "Kamu di jenjang apa?" },
    semester: { title: "Sekarang semester berapa?" },
    field: { title: "Belajar di bidang apa?", hint: "Contoh di catatanmu menyesuaikan bidang ini." },
    goals: { title: "Mau capai apa?", hint: "Boleh pilih lebih dari satu." },
    exam: { title: "Ujiannya biasanya seperti apa?", hint: "Biar latihan soalnya mirip. Boleh dilewati." },
    struggles: { title: "Apa yang paling menghambat?", hint: "Maha akan menyesuaikan cara menjelaskan. Boleh dilewati." },
    interests: { title: "Di luar kuliah, suka apa?", hint: "Sesekali dipakai buat contoh. Boleh dilewati." },
    daily: { title: "Mau belajar berapa lama?", hint: "Putar jamnya. Bisa diubah kapan saja." },
    time: { title: "Kapan paling enak belajar?", hint: "Geser ke waktumu." },
    styles: { title: "Paling cepat paham dengan cara apa?", hint: "Pilih semua yang cocok." },
    tone: { kicker: "Terakhir!", title: "Mau Maha ngobrol gimana?" },
    account: { kicker: `Tinggal satu langkah, ${first}!`, title: "Simpan rencanamu", hint: "Buat akun gratis supaya rencana belajarmu tersimpan." },
  };

  const go = (to: number, d: "next" | "back") => {
    setDir(d);
    setI(to);
  };
  const enter = dir === "back" ? "step-in-left" : "step-in-right";
  // Warna poster bergiliran jingga → biru → hijau tiap layar (seperti aplikasi mood di moodboard); rencana selalu jingga
  const sky = step === "time" && a.studyTime ? SKY[a.studyTime as keyof typeof SKY] : undefined;
  const tone = step === "plan" ? POSTER[0] : sky ? sky.bg : POSTER[i % POSTER.length];
  // Jawaban layar ini (untuk reaksi Maha saat memilih); nama & akun tidak (bereaksi per huruf terasa gelisah)
  const picked: Partial<Record<StepKey, unknown>> = {
    level: a.level, semester: a.semester, field: a.field, goals: a.goals, exam: a.examTypes, struggles: a.struggles,
    interests: a.interests, daily: a.dailyMinutes || "", time: a.studyTime, styles: a.styles, tone: a.tone,
  };
  const pickKey = JSON.stringify(picked[step] ?? "");

  // Tombol bawah (sama di semua layar, termasuk sambutan: aksi utama selalu di jangkauan jempol)
  const footer = (
    <footer className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-card sm:static sm:border-0 sm:bg-transparent">
      {/* HP: bilah bawah selebar layar (jangkauan jempol); desktop: tombol biasa di bawah isi, rata kanan */}
      <div className="mx-auto max-w-xl px-4 py-3.5 sm:flex sm:justify-end sm:px-0 sm:pb-14 sm:pt-8">
        <Button
          variant={skipping ? "secondary" : "primary"}
          size="lg"
          className={cn("h-12 w-full text-base pointer-coarse:h-12 sm:w-auto sm:min-w-44 sm:px-10", skipping && "border-2")}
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

  // Baris atas di dalam poster: kembali (✕ = batal saat diubah dari Profil) + bilah kemajuan putih
  const topRow = (
    <div className="relative z-20 flex items-center gap-1.5 px-2 pt-2 sm:px-3 sm:pt-3">
      <button
        type="button"
        onClick={() => (i > 0 ? go(i - 1, "back") : router.push("/profil"))}
        aria-label={i > 0 ? "Kembali" : "Batal"}
        className="press grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15"
      >
        {i > 0 ? <ArrowLeft className="size-6" strokeWidth={2.6} /> : <X className="size-6" strokeWidth={2.6} />}
      </button>
      <div
        role="progressbar"
        aria-label="Kemajuan kenalan"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="mr-3 h-3.5 flex-1 overflow-hidden rounded-full bg-black/20"
      >
        <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-out" style={{ width: `${Math.max(progress, 4)}%` }} />
      </div>
    </div>
  );

  // Poster: HP selebar layar dengan sudut bawah membulat; dari `sm` kartu di kolom tengah (sama bentuknya, tidak raksasa)
  const poster = "relative overflow-hidden text-white transition-colors duration-500 rounded-b-[32px] sm:mx-auto sm:mt-4 sm:max-w-xl sm:rounded-[32px]";

  // Sambutan: poster jingga dengan judul kapital di atas dan Maha menyapa naik dari tepi bawahnya
  if (step === "welcome") {
    return (
      <div className="flex min-h-dvh flex-col bg-paper">
        <section className={cn(poster, tone, "flex h-[clamp(390px,60dvh,500px)] flex-col sm:h-[440px]")}>
          <div className="relative z-20 flex h-14 items-center justify-end px-2 sm:px-3">
            {guest && (
              <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/15 pointer-coarse:min-h-[44px] pointer-coarse:py-3">
                Sudah punya akun? Masuk
              </Link>
            )}
          </div>
          <h1 className="poster-title fade-up relative z-10 px-6 text-center text-[36px] sm:text-[44px]">
            Kita mulai
            <br />
            dari kamu.
          </h1>
          <div aria-hidden className="pointer-events-none absolute -bottom-1 left-1/2 w-[262px] -translate-x-1/2 sm:w-[290px]">
            {/* titik tengah wajah di viewBox closeup "0 12 196 158": (102, 105) → (0,52; 0,59) */}
            <MahaRig pose="wave" className="block w-full" follow={{ x: 0.52, y: 0.59 }} />
          </div>
        </section>
        <main className="mx-auto w-full max-w-xl px-5 pb-32 pt-6 sm:px-1 sm:pb-0">
          <p className="fade-up text-pretty text-center text-[16px] leading-relaxed text-muted sm:text-[17px]">
            Jawab beberapa pertanyaan singkat, biar Maha tahu cara belajarmu.
          </p>
        </main>
        {footer}
      </div>
    );
  }

  // Rencana: angka raksasa di poster jingga (seperti layar streak Duolingo), Maha memeluk kalender di kanan
  if (step === "plan") {
    const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
    const time = STUDY_TIMES.find((t) => t.key === a.studyTime);
    return (
      <div className="flex min-h-dvh flex-col bg-paper">
        <section className={cn(poster, tone, "min-h-[250px] sm:min-h-[270px]")}>
          {topRow}
          <div key={step} className={cn(enter, "relative z-10 px-6 pb-8 pr-[10.5rem] pt-2 sm:px-8 sm:pr-[13rem]")}>
            <p className="text-[15px] font-semibold text-white">Rencanamu siap, {first}!</p>
            <p className="tabular mt-1 font-landing text-[76px] font-extrabold leading-none sm:text-[88px]">
              {daily ? <CountUp value={daily.minutes} /> : "–"}
            </p>
            <p className="poster-title mt-1 font-landing text-[24px] font-extrabold sm:text-[28px]">menit sehari</p>
          </div>
          <div aria-hidden className="pointer-events-none absolute -bottom-3 right-2 w-[150px] sm:right-6 sm:w-[184px]">
            <MahaRig pose="plan" className="block w-full" />
          </div>
        </section>
        <main className="mx-auto w-full max-w-xl px-4 pb-36 pt-5 sm:px-0 sm:pb-0">
          <div className="pop-in divide-y-2 divide-line rounded-3xl border-2 border-line bg-card">
            <div className="flex items-center gap-4 px-5 py-4">
              <FlatIcon name="bolt" className="size-9" />
              <div>
                <p className="tabular text-[16px] font-bold text-ink">Target {daily?.xp ?? 40} XP sehari</p>
                <p className="text-[13.5px] text-muted">Kumpulkan dari membaca bab, kuis, dan flashcard.</p>
              </div>
            </div>
            <div className="flex items-center gap-4 px-5 py-4">
              <FlatIcon name={time?.key ?? "siang"} className="size-9" />
              <div>
                <p className="text-[16px] font-bold text-ink">Belajar {time ? time.label.toLowerCase() : "kapan saja"}</p>
                <p className="text-[13.5px] text-muted">{time ? time.desc.replace(" – ", "–") : "Atur kapan saja di Profil."}</p>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-[13.5px] text-muted">Catatan, contoh, dan latihan menyesuaikan jawabanmu. Bisa diubah kapan saja di Profil.</p>
          {error && (
            <div className="mt-4">
              <ErrorText>{error}</ErrorText>
            </div>
          )}
        </main>
        {footer}
      </div>
    );
  }

  const q = ask[step];
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {/* Poster pertanyaan: judul kapital di kiri, kepala Maha mengintip dari tepi bawah di kanan. Poster & Maha tetap
          terpasang antar-pertanyaan (warna berganti halus, Maha mengangguk); hanya judulnya yang masuk bergeser. */}
      <section className={cn(poster, tone, "min-h-[212px] sm:min-h-[236px]")}>
        {topRow}
        <div key={step} className={cn(enter, "relative z-10 px-5 pb-8 pr-[10.5rem] pt-2 sm:px-7 sm:pr-[12.5rem]")}>
          {q.kicker && <p className="mb-1.5 text-[15px] font-semibold text-white">{q.kicker}</p>}
          <h1 className="poster-title text-balance text-[26px] sm:text-[32px]">{q.title}</h1>
        </div>
        {/* Layar waktu belajar: poster jadi langit waktu yang dipilih, matahari/bulan bergerak di belakang Maha */}
        {step === "time" && <SkyBody time={a.studyTime} />}
        {/* tepi poster tepat di bawah mulut: bottom = −40 × lebar / 150 */}
        <PosterHead cue={step} dir={dir} pick={pickKey} className="-bottom-[37px] right-4 w-[140px] sm:-bottom-[45px] sm:right-6 sm:w-[168px]" />
      </section>

      <main className="mx-auto w-full max-w-xl px-4 pb-36 pt-5 sm:px-0 sm:pb-0 sm:pt-6">
        <div key={step} className={enter}>
          {q.hint && <p className="mb-5 text-[15px] leading-snug text-muted">{q.hint}</p>}
          {body()}
        </div>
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
        return <DailyDial value={a.dailyMinutes} options={DAILY} onChange={(m) => set("dailyMinutes", m)} />;
      case "time":
        return <TimeSlider value={a.studyTime} options={STUDY_TIMES} icon={(k) => <FlatIcon name={k} className="size-8" />} onChange={(k) => set("studyTime", k)} />;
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

/** Warna poster bergiliran (teks putih: jingga 4,97:1, hijau 5,0:1, biru 4,36:1 hanya untuk judul besar). */
const POSTER = ["bg-[var(--primary-solid)]", "bg-[var(--flat-blue-deep)]", "bg-[var(--success-solid)]"];

/** Langit poster layar waktu belajar (teks putih ≥ 3:1 untuk judul besar). */
const SKY = {
  pagi: { bg: "bg-[var(--flat-blue-deep)]", x: 55, y: 84, moon: false },
  siang: { bg: "bg-[var(--flat-blue-deep)]", x: 81, y: 30, moon: false },
  sore: { bg: "bg-[var(--primary-solid)]", x: 97, y: 60, moon: false },
  malam: { bg: "bg-[var(--maha-cap)]", x: 71, y: 34, moon: true },
  larut: { bg: "bg-[var(--maha-cap)]", x: 95, y: 30, moon: true },
} as const;

/** Matahari (amber) atau bulan sabit (krem) yang berpindah halus sesuai waktu, plus bintang kecil saat malam. */
function SkyBody({ time }: { time: string }) {
  const at = SKY[time as keyof typeof SKY];
  if (!at) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {at.moon &&
        [[66, 62], [84, 40], [97, 74], [62, 36]].map(([x, y]) => (
          <span key={x} className="fade-up absolute size-1.5 rounded-full bg-[var(--flat-cream)]" style={{ left: `${x}%`, top: `${y}%` }} />
        ))}
      <svg
        viewBox="0 0 40 40"
        className="absolute size-14 -translate-x-1/2 transition-[left,top] duration-700 ease-out sm:size-16"
        style={{ left: `${at.x}%`, top: `${at.y}%` }}
      >
        {at.moon ? (
          <path fill="var(--flat-cream)" d="M24 3a17 17 0 1 0 13 26A14 14 0 0 1 24 3Z" />
        ) : (
          <circle cx="20" cy="20" r="17" fill="var(--flat-amber)" />
        )}
      </svg>
    </div>
  );
}
