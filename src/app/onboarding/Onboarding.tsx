"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Compass, GraduationCap, Heart, HeartHandshake, Lightbulb, MessageCircle, PencilLine, X, type LucideIcon } from "lucide-react";
import { Button, CountUp, ErrorText } from "@/components/ui";
import { Mascot } from "@/components/Mascot";
import { api } from "@/lib/fetcher";
import { MASCOT_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CampusField } from "@/components/CampusField";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import {
  DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES,
} from "@/lib/onboarding";
import { answersBody, clearDraft, guestId, loadDraft, resetGuestId, saveDraft, trackGuest, type Answers, type StepKey } from "@/lib/onboarding-draft";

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
 * Kenalan (onboarding) ala Duolingo: satu pertanyaan per layar; memilih jawaban tidak otomatis pindah layar (pengguna menekan Lanjut). Jawabannya jadi profil
 * murid untuk semua fitur AI (`preferencesPrompt` di src/lib/onboarding.ts). `edit` = diubah dari Profil.
 * `guest` = belum punya akun (mis. dari tautan Instagram): jawaban disimpan sementara di perangkat (`onboarding-draft.ts`),
 * lalu akun dibuat di layar terakhir dan jawabannya dikirim ke server.
 * `google` = tombol "Lanjutkan dengan Google" tersedia di layar akun (akun Google → kembali ke /onboarding sebagai pengguna
 * masuk, draf di perangkat tetap dipakai). `notice` = galat dari perjalanan ke Google yang gagal.
 */
export function Onboarding({ initial, edit, guest = false, next: after, google = false, notice = "" }: { initial: Answers; edit: boolean; guest?: boolean; next?: string; google?: boolean; notice?: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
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

  const next = () => setI((n) => n + 1);

  // Desktop: di layar pilihan, Enter = Lanjut. Enter saat fokus di tombol/tautan/isi teks tidak diganggu (itu memakai Enter sendiri).
  const enterOk = CHOICE_STEPS.includes(step) && valid[step];
  useEffect(() => {
    if (!enterOk) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !(e.target instanceof HTMLElement) || ["BUTTON", "INPUT", "TEXTAREA", "A"].includes(e.target.tagName)) return;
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

  const bubble: Record<StepKey, string> = {
    welcome: `Hai! Aku ${MASCOT_NAME}, teman belajarmu.`,
    name: "Jawab beberapa pertanyaan singkat dulu ya (±2 menit), biar caraku menjelaskan pas buat kamu. Pertama, aku panggil kamu siapa?",
    level: `Wah, nama yang bagus, ${first}! Salam kenal ya. Sekarang kamu di jenjang apa?`,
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
    account: `Tinggal satu langkah, ${first}! Buat akun gratis supaya rencana belajarmu tersimpan.`,
  };

  return (
    <div className="app-glow flex min-h-dvh flex-col">
      {/* Susunan Duolingo: baris atas dan bilah bawah lebih lebar (max-w-5xl) daripada kolom isi (max-w-2xl), jadi bilah
          kemajuan memanjang dan tombol Lanjut ada di kanan. Sambutan tanpa logo dan tanpa bilah kemajuan (logo di sini
          ditolak pemilik: "tidak perlu"); tamu hanya melihat tautan Masuk di kanan atas. */}
      <header className="mx-auto flex w-full max-w-5xl shrink-0 items-center gap-4 px-4 pt-5 sm:px-6 sm:pt-8">
        {step === "welcome" ? (
          guest && (
            <Link href="/login" className="-mr-3 ml-auto inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:min-h-[44px]">
              Sudah punya akun? Masuk
            </Link>
          )
        ) : (
          <>
            {/* Kembali; di layar pertama saat diubah dari Profil = batal */}
            <button
              onClick={() => (i > 0 ? setI(i - 1) : router.push("/profil"))}
              aria-label={i > 0 ? "Kembali" : "Batal"}
              className="text-muted hover:text-ink pointer-coarse:min-h-[44px]"
            >
              {i > 0 ? <ArrowLeft /> : <X />}
            </button>
            <div
              role="progressbar"
              aria-label="Kemajuan kenalan"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="h-4 flex-1 overflow-hidden rounded-full bg-raised"
            >
              <div className="relative h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }}>
                <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-on-primary/25" />
              </div>
            </div>
          </>
        )}
      </header>

      <main key={step} className={cn("mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pb-32 animate-in", step === "welcome" ? "pt-2" : "pt-7 sm:pt-9")}>
        {/* Sambutan & rencana = maskot di tengah dengan gelembung di atasnya; tiap pertanyaan = maskot kecil di kiri +
            gelembung. Adegan khusus onboarding: menyambut dengan tangan terbuka, mencatat jawaban di papan klip, lalu
            dua jempol. Ukuran maskot tengah = xl (versi lebih besar dinilai pemilik "kebesaran"). */}
        {step === "welcome" || step === "plan" ? (
          // Sambutan hanya gelembung + maskot (judul & paragraf ala landing di bawahnya ditolak pemilik: "tidak perlu")
          <div className={cn("flex flex-col items-center text-center", step === "welcome" ? "my-auto py-4" : "mb-5 sm:mb-6")}>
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
              name="nickname"
              autoComplete="nickname"
              aria-label="Nama panggilan"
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
                name="program-studi"
                autoComplete="off"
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
              <Option key={o.key} emoji={o.emoji} label={o.label} selected={a.level === o.key} onClick={() => set("level", o.key)} />
            ))}
          </Options>
        )}

        {step === "semester" && (
          <Options>
            {SEMESTERS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.semester === o.key} onClick={() => set("semester", o.key)} />
            ))}
          </Options>
        )}

        {step === "field" && (
          <Options grid>
            {FIELDS.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} selected={a.field === o.key} onClick={() => set("field", o.key)} />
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
                  className={cn("inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[15px] font-semibold pointer-coarse:py-3", CHOICE, on ? CHOICE_ON : CHOICE_OFF)}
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
                onClick={() => set("dailyMinutes", o.minutes)}
              />
            ))}
          </Options>
        )}

        {step === "time" && (
          <Options>
            {STUDY_TIMES.map((o) => (
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.studyTime === o.key} onClick={() => set("studyTime", o.key)} />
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
              <Option key={o.key} emoji={o.emoji} label={o.label} desc={o.desc} selected={a.tone === o.key} onClick={() => set("tone", o.key)} />
            ))}
          </Options>
        )}

        {step === "plan" && <Plan a={a} />}

        {step === "account" && (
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
            <input
              autoFocus={!google}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              aria-label="Email"
              autoComplete="email"
              required
              className="w-full rounded-2xl border border-line bg-card px-5 py-4 text-[16px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata sandi (minimal 8 karakter)"
              aria-label="Kata sandi"
              autoComplete="new-password"
              minLength={8}
              required
              className="w-full rounded-2xl border border-line bg-card px-5 py-4 text-[16px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ulangi kata sandi"
              aria-label="Ulangi kata sandi"
              autoComplete="new-password"
              required
              className="w-full rounded-2xl border border-line bg-card px-5 py-4 text-[16px] font-semibold outline-none placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15"
            />
            <p className="text-sm leading-relaxed text-muted">
              Dengan mendaftar, kamu menyetujui{" "}
              <Link href="/ketentuan" target="_blank" className="font-semibold text-ink hover:underline">Ketentuan Layanan</Link> dan{" "}
              <Link href="/privasi" target="_blank" className="font-semibold text-ink hover:underline">Kebijakan Privasi</Link>.
            </p>
            <p className="text-sm text-muted">
              Sudah punya akun?{" "}
              <Link href="/login" className="font-semibold text-primary hover:underline">Masuk</Link>
            </p>
          </form>
        )}
        {error && (
          <div className="mt-4">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
      </main>

      {/* Tombol bawah */}
      <footer className="fixed inset-x-0 bottom-0 border-t-2 border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-3 px-4 py-4 sm:px-6 sm:py-5">
          {optional && <p className="mr-auto hidden text-sm text-muted sm:block">Boleh dilewati</p>}
          <Button
            variant={skipping ? "secondary" : "primary"}
            size="lg"
            className="h-12 w-full text-base sm:w-auto sm:min-w-44 sm:px-10 pointer-coarse:h-12"
            disabled={!valid[step]}
            loading={saving}
            type={step === "account" ? "submit" : "button"}
            form={step === "account" ? "account-form" : undefined}
            onClick={step === "account" ? undefined : step === "plan" && !guest ? finish : next}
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
    </div>
  );
}

/** Gelembung bicara maskot; ekornya ke kiri (maskot di kiri) atau ke bawah (maskot di bawahnya). */
function Bubble({ children, tail }: { children: React.ReactNode; tail: "left" | "down" }) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border-2 border-line bg-card px-5 py-3.5 font-semibold leading-snug",
        tail === "down" ? "max-w-md text-balance text-[18px] sm:text-xl" : "max-w-xl text-[16px] sm:text-[17px]",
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

// Pilihan jawaban ala Duolingo: garis tepi 2px + alas "3D" dari bayangan (bukan border bawah, supaya tinggi kartu tidak
// berubah saat ditekan). Terpilih = oranye lembut, garis & alas oranye.
const CHOICE = "border-2 transition active:translate-y-0.5";
const CHOICE_OFF = "border-line bg-card shadow-[0_3px_0_var(--line)] hover:bg-raised active:shadow-[0_1px_0_var(--line)]";
const CHOICE_ON = "border-primary bg-primary-soft text-primary shadow-[0_3px_0_var(--primary)] active:shadow-[0_1px_0_var(--primary)]";

function Option({
  emoji, label, desc, selected, multi, onClick,
}: { emoji: string; label: string; desc?: string; selected: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={multi ? selected : undefined}
      className={cn("flex items-center gap-4 rounded-2xl px-5 py-4 text-left", CHOICE, selected ? CHOICE_ON : CHOICE_OFF)}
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

type Tone = "primary" | "sun" | "info" | "success" | "danger" | "muted";
/** Isian berwarna pekat + warna tulisan/ikon di atasnya, semua dari token. Di tema gelap isiannya terang, jadi tulisannya
 *  memakai warna latar halaman (gelap); kontras ≥ 4,6:1 di kedua tema. */
const SOLID: Record<Tone, string> = {
  primary: "bg-primary text-on-primary",
  sun: "bg-sun text-paper",
  info: "bg-info text-paper",
  success: "bg-success text-paper",
  danger: "bg-danger text-paper",
  muted: "bg-muted text-paper",
};
const TONE_TEXT = { primary: "text-primary", sun: "text-sun", info: "text-info" } as const;

/** Kotak angka seperti layar "pelajaran selesai" Duolingo: bingkai berwarna berlabel, angkanya di panel dalam. */
function Stat({ tone, label, unit, children }: { tone: keyof typeof TONE_TEXT; label: string; unit: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col rounded-2xl p-[3px]", SOLID[tone])}>
      {/* Ukuran label ikut lebar layar supaya tetap satu baris di HP 320px (tiga kotak sebaris) */}
      <p className="whitespace-nowrap pb-1 pt-0.5 text-center text-[length:clamp(10px,3vw,13px)] font-bold">{label}</p>
      <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-card px-1 py-3 text-center sm:py-4">
        <p className={cn("font-display text-[22px] font-bold leading-none sm:text-[28px]", TONE_TEXT[tone])}>{children}</p>
        <p className="mt-1.5 text-[11.5px] font-semibold leading-tight text-muted sm:text-[13px]">{unit}</p>
      </div>
    </div>
  );
}

type Row = { icon: LucideIcon; tone: Tone; title: string; value: string };

/**
 * Ringkasan akhir, meniru susunan Duolingo: tiga kotak angka (target harian), lalu daftar cara AI menyesuaikan diri
 * dengan ubin ikon berwarna pekat (ikon garis di lingkaran redup tenggelam di tema gelap). Selebar kolom isi, sama
 * dengan pilihan jawaban di layar lain. Bukan daftar emoji.
 */
function Plan({ a }: { a: Answers }) {
  const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
  const time = STUDY_TIMES.find((t) => t.key === a.studyTime);
  const rows: Row[] = [
    { icon: Compass, tone: "primary", title: "Fokus belajarmu", value: labels(GOALS, a.goals) },
    { icon: Lightbulb, tone: "info", title: "Cara AI menjelaskan", value: labels(STYLES, a.styles) },
    ...(a.examTypes.length ? [{ icon: PencilLine, tone: "success" as const, title: "Latihan soal dibuat mirip ujianmu", value: labels(EXAM_TYPES, a.examTypes) }] : []),
    ...(a.struggles.length ? [{ icon: HeartHandshake, tone: "sun" as const, title: "Yang akan kubantu", value: labels(STRUGGLES, a.struggles) }] : []),
    ...(a.interests.length ? [{ icon: Heart, tone: "danger" as const, title: "Contoh sesekali dari minatmu", value: labels(INTERESTS, a.interests) }] : []),
    { icon: MessageCircle, tone: "muted", title: "Gaya bahasa", value: TONES.find((t) => t.key === a.tone)?.label ?? "–" },
  ];
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="stagger grid grid-cols-3 gap-2.5 sm:gap-4">
        <Stat tone="primary" label="Target harian" unit="menit / hari">
          {daily ? <CountUp value={daily.minutes} /> : "–"}
        </Stat>
        <Stat tone="sun" label="Target XP" unit="XP / hari">
          {daily ? <CountUp value={daily.xp} delay={40} /> : "–"}
        </Stat>
        <Stat tone="info" label="Waktu belajar" unit={time?.desc ?? ""}>
          {time?.label ?? "–"}
        </Stat>
      </div>
      <ul className="stagger divide-y-2 divide-line rounded-3xl border-2 border-line bg-card px-4 py-1 sm:px-5">
        {rows.map((r) => (
          <li key={r.title} className="flex items-center gap-3.5 py-3.5 sm:gap-4">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-[14px]", SOLID[r.tone])}>
              <r.icon className="size-[22px]" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="font-bold leading-snug">{r.title}</p>
              <p className="mt-0.5 text-pretty text-sm leading-snug text-muted">{r.value}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-center text-sm text-muted">Catatan bab, Chat AI, kuis, dan latihan soal menyesuaikan pilihanmu. Bisa diubah kapan saja di Profil.</p>
    </div>
  );
}
