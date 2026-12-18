"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Check, Minus, Pause, Play, Plus, RotateCcw, Settings2, SkipForward, Timer, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

type Mode = "fokus" | "istirahat";
type Settings = { fokus: number; istirahat: number; notify: boolean; sound: boolean };

const LABEL: Record<Mode, string> = { fokus: "Fokus", istirahat: "Istirahat" };
const DEFAULTS: Settings = { fokus: 25, istirahat: 5, notify: true, sound: true };
const PRESETS = [
  [25, 5],
  [50, 10],
  [90, 15],
] as const;

// Pengaturan disimpan di localStorage, dibaca lewat useSyncExternalStore agar aman saat hidrasi.
const KEY = "mhs_focus";
const listeners = new Set<() => void>();
function readRaw() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}
function parse(raw: string): Settings {
  try {
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}
function save(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  listeners.forEach((fn) => fn());
}

/**
 * Default awal mengikuti jawaban Kenalan "waktu belajar per hari": 10 menit → 10/3, 60 menit → 50/10, lainnya 25/5.
 * Hanya berlaku selama user belum pernah menyimpan pengaturannya sendiri; setelah itu tidak pernah ditimpa.
 */
function seedFocusDefaults(dailyMinutes?: number | null) {
  if (readRaw()) return;
  const fokus = dailyMinutes === 10 ? 10 : dailyMinutes === 60 ? 50 : DEFAULTS.fokus;
  const istirahat = dailyMinutes === 10 ? 3 : dailyMinutes === 60 ? 10 : DEFAULTS.istirahat;
  if (fokus === DEFAULTS.fokus && istirahat === DEFAULTS.istirahat) return;
  save({ ...DEFAULTS, fokus, istirahat });
}

// Hanya dipanggil dari event/timer, bukan saat render.
const now = () => Date.now();

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
    // Browser membatasi jumlah AudioContext yang terbuka: tutup setelah bunyi selesai supaya sesi berikutnya tetap berbunyi
    setTimeout(() => ctx.close().catch(() => {}), 1200);
  } catch {}
}

function notify(title: string, body: string) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      const n = new Notification(title, { body, tag: "mhs-focus" });
      n.onclick = () => {
        window.focus();
        n.close();
      };
    }
  } catch {}
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
}

const permission = () => ("Notification" in window ? Notification.permission : "unsupported");

function Stepper({ label, value, step, max, onChange }: { label: string; value: number; step: number; max: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(1, Math.round(v) || 1)));
  const btn = "grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-40 pointer-coarse:size-[40px]";
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-0.5 rounded-full border-2 border-line bg-card p-0.5 dark:bg-raised">
        <button type="button" className={btn} onClick={() => set(value - step)} disabled={value <= 1} aria-label={`Kurangi ${label}`}>
          <Minus className="size-4" strokeWidth={1.8} />
        </button>
        <input
          type="number"
          inputMode="numeric"
          value={value}
          min={1}
          max={max}
          onChange={(e) => set(Number(e.target.value))}
          className="w-10 bg-transparent text-center text-[16px] font-bold tabular-nums outline-none sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          aria-label={`${label} (menit)`}
        />
        <button type="button" className={btn} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Tambah ${label}`}>
          <Plus className="size-4" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, icon, label, desc }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; desc?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex w-full items-center gap-3 text-left">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", on ? "bg-primary-solid text-on-primary" : "bg-raised text-muted")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        {desc && <span className="block text-xs text-muted">{desc}</span>}
      </span>
      <span className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", on ? "bg-primary-solid" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all", on ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );
}

// Status sesi (berjalan/dijeda, panel terbuka) dibagi lewat store modul: host di layout menghitung waktunya,
// tombol di sidebar desktop, laci HP, dan lencana tombol ☰ hanya membacanya. Tetap berjalan saat pindah halaman.
type Run = { mode: Mode; endAt: number | null; paused: number | null; now: number; done: string; open: boolean; view: "timer" | "settings" };
const IDLE: Run = { mode: "fokus", endAt: null, paused: null, now: 0, done: "", open: false, view: "timer" };
let run = IDLE;
const runListeners = new Set<() => void>();
function setRun(patch: Partial<Run>) {
  run = { ...run, ...patch };
  runListeners.forEach((fn) => fn());
}
function subscribeRun(fn: () => void) {
  runListeners.add(fn);
  return () => {
    runListeners.delete(fn);
  };
}

export function openFocusTimer() {
  setRun({ open: true, view: "timer" });
}
export function toggleFocusTimer() {
  setRun({ open: !run.open, view: "timer" });
}

const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

/** Status timer untuk tombol di sidebar/laci: sisa waktu, progres, dan label singkat. */
export function useFocusTimer() {
  const settings = parse(useSyncExternalStore(subscribe, readRaw, () => ""));
  const r = useSyncExternalStore(subscribeRun, () => run, () => IDLE);
  // Saat hidrasi snapshot masih nilai server (default 25/5) sebelum localStorage terbaca;
  // waktu dikosongkan dulu supaya baris sidebar tidak berkedip dari 25:00 ke setelan pengguna.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const total = settings[r.mode] * 60;
  const running = r.endAt !== null;
  const left = running ? Math.max(0, Math.ceil((r.endAt! - r.now) / 1000)) : (r.paused ?? total);
  const active = running || r.paused !== null;
  return {
    ...r,
    settings,
    total,
    left,
    running,
    active,
    pct: 1 - left / total,
    time: mounted ? mmss(left) : "",
    label: !active ? "Timer Fokus" : running ? LABEL[r.mode] : "Dijeda",
  };
}

export type FocusTimerState = ReturnType<typeof useFocusTimer>;

/** Ikon timer; saat sesi aktif berubah jadi cincin progres (titik = berjalan, dua garis = dijeda). */
export function TimerIcon({ t, className }: { t: FocusTimerState; className?: string }) {
  if (!t.active) return <Timer className={className} strokeWidth={1.6} aria-hidden />;
  const color = t.mode === "fokus" ? "var(--primary)" : "var(--success)";
  const c = 2 * Math.PI * 9;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.2" />
      <circle cx="12" cy="12" r="9" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - t.pct)} transform="rotate(-90 12 12)" />
      {t.running ? <circle cx="12" cy="12" r="2.6" fill={color} /> : <path d="M10 9.5v5M14 9.5v5" stroke={color} strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

/**
 * Panel Timer Fokus (Pomodoro), dipasang sekali di layout. Tidak punya tombol mengambang: dibuka dari baris
 * "Timer Fokus" di sidebar (desktop, panel di samping sidebar) atau laci ☰ (HP/tablet, bottom sheet).
 */
export function FocusTimer({ dailyMinutes }: { dailyMinutes?: number | null }) {
  const t = useFocusTimer();
  const { settings } = t;
  const [perm, setPerm] = useState<string>("default");

  useEffect(() => {
    seedFocusDefaults(dailyMinutes);
  }, [dailyMinutes]);

  useEffect(() => {
    if (t.endAt === null) return;
    const endAt = t.endAt;
    const mode = t.mode;
    const id = setInterval(() => {
      const n = now();
      if (n < endAt) {
        // Perbarui hanya saat angka detiknya berubah, supaya sidebar tidak dirender ulang tiap 0,5 detik.
        if (Math.ceil((endAt - n) / 1000) !== Math.ceil((endAt - run.now) / 1000)) setRun({ now: n });
        return;
      }
      const next: Mode = mode === "fokus" ? "istirahat" : "fokus";
      const msg =
        mode === "fokus"
          ? `Sesi fokus ${settings.fokus} menit selesai. Istirahat ${settings.istirahat} menit dulu, ya!`
          : `Istirahat selesai. Yuk lanjut fokus ${settings.fokus} menit lagi!`;
      setRun({ endAt: null, paused: null, mode: next, done: msg, open: true, view: "timer" });
      if (settings.sound) beep();
      if (settings.notify) notify(mode === "fokus" ? "Waktunya istirahat ☕" : "Waktunya fokus lagi 🎯", msg);
    }, 500);
    return () => clearInterval(id);
  }, [t.endAt, t.mode, settings.fokus, settings.istirahat, settings.notify, settings.sound]);

  useEffect(() => {
    if (!t.open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setRun({ open: false, view: "timer" });
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [t.open]);

  async function askPermission() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") await Notification.requestPermission().catch(() => {});
    setPerm(Notification.permission);
  }

  const close = () => setRun({ open: false, view: "timer" });
  function start() {
    const n = now();
    // Panel ditutup supaya langsung kembali belajar; hitung mundur tetap terlihat di sidebar / tanda di tombol ☰.
    setRun({ now: n, endAt: n + t.left * 1000, done: "", open: false, view: "timer" });
    if (settings.notify) askPermission();
  }
  const pause = () => setRun({ paused: t.left, endAt: null });
  const reset = (m: Mode = t.mode) => setRun({ endAt: null, paused: null, mode: m, done: "" });
  function update(patch: Partial<Settings>) {
    save({ ...settings, ...patch });
    if (!t.running) setRun({ paused: null });
  }

  if (!t.open) return null;
  const color = t.mode === "fokus" ? "var(--primary)" : "var(--success)";
  const other: Mode = t.mode === "fokus" ? "istirahat" : "fokus";
  const state = t.running ? (t.mode === "fokus" ? "Sedang fokus" : "Sedang istirahat") : t.paused !== null ? "Dijeda" : t.mode === "fokus" ? "Siap fokus" : "Siap istirahat";
  const iconBtn = "grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-line bg-card text-muted transition-colors hover:border-primary/50 hover:text-ink pointer-coarse:size-[46px]";
  const headBtn = "grid size-9 place-items-center rounded-full transition-colors hover:text-ink pointer-coarse:size-[44px]";
  const c = 2 * Math.PI * 45;

  return (
    // HP/tablet: bottom sheet kaca dengan latar gelap. Desktop: kartu solid di samping sidebar, dekat baris Timer
    // Fokus (gaya kartu aplikasi, lihat .focus-panel di globals.css) tanpa latar, halaman tetap bisa dipakai.
    <div
      className="no-print fixed inset-0 z-50 grid items-end justify-items-center bg-black/50 backdrop-blur-sm lg:pointer-events-none lg:z-40 lg:block lg:bg-transparent lg:backdrop-blur-none"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div role="dialog" aria-labelledby="focus-title" className="focus-panel glass-panel animate-in pointer-events-auto w-full max-w-[480px] rounded-t-3xl p-5 lg:absolute lg:bottom-4 lg:left-[252px] lg:w-[320px] lg:rounded-3xl">
        <div className="flex items-center gap-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", t.mode === "fokus" ? "bg-primary-soft text-primary" : "bg-success-soft text-success")}>
            {t.view === "timer" ? <Timer className="size-5" strokeWidth={1.8} /> : <Settings2 className="size-5" strokeWidth={1.8} />}
          </span>
          <div className="min-w-0 flex-1">
            <p id="focus-title" className="font-display text-lg font-bold leading-tight">{t.view === "timer" ? "Timer Fokus" : "Pengaturan Timer"}</p>
            {t.view === "settings" && <p className="truncate text-xs text-muted">Disimpan di perangkat ini</p>}
          </div>
          <div className="-mr-1.5 flex items-center">
            <button
              onClick={() => {
                setRun({ view: t.view === "timer" ? "settings" : "timer" });
                setPerm(permission());
              }}
              className={cn(headBtn, t.view === "settings" ? "text-primary" : "text-muted")}
              aria-label="Pengaturan timer"
              aria-pressed={t.view === "settings"}
              title="Pengaturan"
            >
              <Settings2 className="size-[18px]" strokeWidth={1.6} />
            </button>
            <button onClick={close} className={cn(headBtn, "text-muted")} aria-label="Tutup" title="Tutup">
              <X className="size-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {t.view === "timer" ? (
          <>
            {/* Pilihan bersegmen seperti tab Flashcards */}
            <div role="tablist" aria-label="Jenis sesi" className="mt-4 flex rounded-full border-2 border-line bg-card p-1 dark:bg-raised">
              {(["fokus", "istirahat"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={t.mode === m}
                  onClick={() => reset(m)}
                  className={cn(
                    "h-9 flex-1 rounded-full text-sm font-semibold transition-colors pointer-coarse:h-[44px]",
                    t.mode === m ? "bg-raised text-ink dark:bg-paper" : "text-muted hover:text-ink",
                  )}
                >
                  {LABEL[m]} · {settings[m]} mnt
                </button>
              ))}
            </div>
            {t.done && (
              <p
                className={cn(
                  "mt-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium",
                  t.mode === "fokus" ? "bg-primary-soft text-primary" : "bg-success-soft text-success",
                )}
              >
                {t.done}
              </p>
            )}
            <div className="relative mx-auto mt-5 grid size-40 place-items-center" role="timer" aria-label={`${state}, sisa ${t.time}`}>
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r="45" fill="none" strokeWidth="7" stroke={`color-mix(in oklab, ${color} 16%, transparent)`} />
                <circle
                  cx="50" cy="50" r="45" fill="none" strokeWidth="7" strokeLinecap="round"
                  stroke={color} strokeDasharray={c} strokeDashoffset={c * (1 - t.pct)}
                  className="transition-[stroke-dashoffset] duration-500"
                />
              </svg>
              <div className="text-center" aria-hidden>
                <span className="block font-display text-[34px] font-bold leading-none tabular-nums">{t.time}</span>
                <span className={cn("mt-1.5 block text-xs font-medium", !t.active && "text-muted")} style={t.active ? { color } : undefined}>
                  {state}
                </span>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button size="lg" className="flex-1" onClick={t.running ? pause : start}>
                {t.running ? <Pause className="size-4" /> : <Play className="size-4" />}
                {t.running ? "Jeda" : t.paused !== null ? "Lanjut" : t.mode === "fokus" ? "Mulai fokus" : "Mulai istirahat"}
              </Button>
              <button onClick={() => reset()} className={iconBtn} aria-label="Ulang dari awal" title="Ulang dari awal">
                <RotateCcw className="size-[18px]" strokeWidth={1.8} />
              </button>
              <button onClick={() => reset(other)} className={iconBtn} aria-label={`Lewati ke ${LABEL[other].toLowerCase()}`} title={`Lewati ke ${LABEL[other].toLowerCase()}`}>
                <SkipForward className="size-[18px]" strokeWidth={1.8} />
              </button>
            </div>
          </>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="space-y-3">
              <Stepper label="Fokus (menit)" value={settings.fokus} step={5} max={180} onChange={(v) => update({ fokus: v })} />
              <Stepper label="Istirahat (menit)" value={settings.istirahat} step={1} max={60} onChange={(v) => update({ istirahat: v })} />
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Pilihan cepat</p>
              <div className="flex gap-2">
                {PRESETS.map(([f, b]) => {
                  const on = settings.fokus === f && settings.istirahat === b;
                  return (
                    <button
                      key={f}
                      onClick={() => update({ fokus: f, istirahat: b })}
                      aria-pressed={on}
                      className={cn(
                        "flex-1 rounded-full border-2 py-1.5 text-xs font-semibold tabular-nums transition-colors pointer-coarse:py-2.5",
                        on ? "border-primary/60 bg-primary-soft text-primary" : "border-line text-muted hover:border-primary/50 hover:text-ink",
                      )}
                    >
                      {f}/{b}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-3 border-t-2 border-line pt-4">
              <Toggle
                on={settings.notify}
                onClick={() => {
                  update({ notify: !settings.notify });
                  if (!settings.notify) askPermission();
                }}
                icon={settings.notify ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                label="Notifikasi"
                desc={
                  perm === "denied"
                    ? "Diblokir browser — izinkan di pengaturan situs"
                    : perm === "unsupported"
                      ? "Browser ini tidak mendukung notifikasi"
                      : "Kabari saat sesi selesai"
                }
              />
              <Toggle
                on={settings.sound}
                onClick={() => update({ sound: !settings.sound })}
                icon={settings.sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
                label="Suara"
                desc="Bunyi bip saat waktu habis"
              />
            </div>
            <Button size="lg" className="w-full" onClick={() => setRun({ view: "timer" })}>
              <Check className="size-4" /> Selesai
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
