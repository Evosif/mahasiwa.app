"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, Check, Minus, Pause, Play, Plus, RotateCcw, Settings2, SkipForward, Target, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const btn = "grid size-8 pointer-coarse:size-[44px] place-items-center rounded-lg text-muted hover:bg-card hover:text-ink disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-1 rounded-xl bg-raised p-1">
        <button type="button" className={btn} onClick={() => set(value - step)} disabled={value <= 1} aria-label={`Kurangi ${label}`}>
          <Minus className="size-4" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          value={value}
          min={1}
          max={max}
          onChange={(e) => set(Number(e.target.value))}
          className="w-10 bg-transparent text-center text-[16px] sm:text-sm font-bold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          aria-label={`${label} (menit)`}
        />
        <button type="button" className={btn} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Tambah ${label}`}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

function Toggle({ on, onClick, icon, label, desc }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; desc?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 text-left">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-primary-soft text-primary" : "bg-raised text-muted")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        {desc && <span className="block text-xs text-muted">{desc}</span>}
      </span>
      <span className={cn("relative h-6 w-10 shrink-0 rounded-full transition", on ? "bg-primary" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );
}

/** Timer Pomodoro mengambang; tetap berjalan saat pindah halaman. */
export function FocusTimer() {
  const settings = parse(useSyncExternalStore(subscribe, readRaw, () => ""));
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"timer" | "settings">("timer");
  const [mode, setMode] = useState<Mode>("fokus");
  const [endAt, setEndAt] = useState<number | null>(null); // null = tidak berjalan
  const [paused, setPaused] = useState<number | null>(null); // sisa detik saat dijeda
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState("");
  const [perm, setPerm] = useState<string>("default");

  const total = settings[mode] * 60;
  const running = endAt !== null;
  const left = running ? Math.max(0, Math.ceil((endAt - tick) / 1000)) : (paused ?? total);

  useEffect(() => {
    if (endAt === null) return;
    const t = setInterval(() => {
      const n = now();
      setTick(n);
      if (n < endAt) return;
      const next: Mode = mode === "fokus" ? "istirahat" : "fokus";
      const msg =
        mode === "fokus"
          ? `Sesi fokus ${settings.fokus} menit selesai. Istirahat ${settings.istirahat} menit dulu, ya!`
          : `Istirahat selesai. Yuk lanjut fokus ${settings.fokus} menit lagi!`;
      setEndAt(null);
      setPaused(null);
      setMode(next);
      setDone(msg);
      setOpen(true);
      setView("timer");
      if (settings.sound) beep();
      if (settings.notify) notify(mode === "fokus" ? "Waktunya istirahat ☕" : "Waktunya fokus lagi 🎯", msg);
    }, 500);
    return () => clearInterval(t);
  }, [endAt, mode, settings.fokus, settings.istirahat, settings.notify, settings.sound]);

  async function askPermission() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") await Notification.requestPermission().catch(() => {});
    setPerm(Notification.permission);
  }

  function start() {
    const n = now();
    setTick(n);
    setEndAt(n + left * 1000);
    setDone("");
    if (settings.notify) askPermission();
  }
  function pause() {
    setPaused(left);
    setEndAt(null);
  }
  function reset(m: Mode = mode) {
    setEndAt(null);
    setPaused(null);
    setMode(m);
    setDone("");
  }
  function update(patch: Partial<Settings>) {
    save({ ...settings, ...patch });
    if (!running) setPaused(null);
  }

  const mmss = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const pct = 1 - left / total;
  const color = mode === "fokus" ? "var(--primary)" : "var(--success)";

  return (
    <div className="focus-timer no-print fixed bottom-4 right-4 z-30 flex flex-col items-end lg:bottom-6 lg:right-6">
      {open && (
        <div className="animate-in mb-3 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-card p-5 shadow-2xl shadow-black/20">
          <div className="flex items-center justify-between">
            <p className="font-semibold">{view === "timer" ? "Timer Fokus" : "Pengaturan Timer"}</p>
            <div className="flex items-center gap-0.5">
              <button
                onClick={() => {
                  setView(view === "timer" ? "settings" : "timer");
                  setPerm(permission());
                }}
                className={cn("rounded-lg p-1.5 hover:bg-raised pointer-coarse:p-[14px]", view === "settings" ? "text-primary" : "text-muted")}
                aria-label="Pengaturan timer"
              >
                <Settings2 className="size-4" />
              </button>
              <button
                onClick={() => {
                  setOpen(false);
                  setView("timer");
                }}
                className="rounded-lg p-1.5 text-muted hover:bg-raised pointer-coarse:p-[14px]"
                aria-label="Tutup"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {view === "timer" ? (
            <>
              <div className="mt-3 flex rounded-xl bg-raised p-1">
                {(["fokus", "istirahat"] as Mode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => reset(m)}
                    className={cn("flex-1 rounded-lg py-1.5 text-sm font-medium", mode === m ? "bg-card text-ink shadow-sm" : "text-muted")}
                  >
                    {LABEL[m]} · {settings[m]}m
                  </button>
                ))}
              </div>
              {done && <p className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-sm font-medium text-primary">{done}</p>}
              <div className="relative mx-auto mt-5 grid size-36 place-items-center">
                <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                  <circle cx="50" cy="50" r="45" fill="none" strokeWidth="6" stroke="var(--raised)" />
                  <circle
                    cx="50" cy="50" r="45" fill="none" strokeWidth="6" strokeLinecap="round"
                    stroke={color} strokeDasharray={282.7} strokeDashoffset={282.7 * (1 - pct)}
                  />
                </svg>
                <div className="text-center">
                  <span className="block text-3xl font-bold tabular-nums">{mmss}</span>
                  <span className="text-xs text-muted">{LABEL[mode]}</span>
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <button
                  onClick={running ? pause : start}
                  className="btn-3d flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary"
                >
                  {running ? <Pause className="size-4" /> : <Play className="size-4" />} {running ? "Jeda" : paused ? "Lanjut" : "Mulai"}
                </button>
                <button onClick={() => reset()} className="grid size-10 place-items-center rounded-xl bg-raised text-muted hover:text-ink" aria-label="Ulang">
                  <RotateCcw className="size-4" />
                </button>
                <button
                  onClick={() => reset(mode === "fokus" ? "istirahat" : "fokus")}
                  className="grid size-10 place-items-center rounded-xl bg-raised text-muted hover:text-ink"
                  aria-label="Lewati"
                >
                  <SkipForward className="size-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-2.5">
                <Stepper label="Fokus (menit)" value={settings.fokus} step={5} max={180} onChange={(v) => update({ fokus: v })} />
                <Stepper label="Istirahat (menit)" value={settings.istirahat} step={1} max={60} onChange={(v) => update({ istirahat: v })} />
              </div>
              <div className="flex gap-2">
                {PRESETS.map(([f, b]) => {
                  const on = settings.fokus === f && settings.istirahat === b;
                  return (
                    <button
                      key={f}
                      onClick={() => update({ fokus: f, istirahat: b })}
                      className={cn(
                        "flex-1 rounded-lg border py-1.5 text-xs font-semibold transition",
                        on ? "border-primary bg-primary-soft text-primary" : "border-line text-muted hover:border-primary/50",
                      )}
                    >
                      {f}/{b}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-3 border-t border-line pt-4">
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
              <button
                onClick={() => setView("timer")}
                className="btn-3d flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary"
              >
                <Check className="size-4" /> Selesai
              </button>
            </div>
          )}
        </div>
      )}
      <button
        onClick={() => {
          // Selalu buka di layar timer supaya tombol Mulai langsung terlihat.
          if (!open) setView("timer");
          setOpen(!open);
        }}
        className={cn(
          "focus-timer-trigger flex min-h-[40px] items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-bold tabular-nums shadow-lg shadow-black/10 transition pointer-coarse:min-h-[44px]",
          running ? "border-primary text-primary" : "border-line text-ink hover:border-primary/50",
        )}
        aria-label={`Timer fokus, ${mmss}`}
        title={`Timer fokus · ${mmss}`}
      >
        <Target className={cn("size-[18px]", running ? "animate-pulse" : "text-primary")} />
        <span className="focus-timer-label">{mmss}</span>
      </button>
    </div>
  );
}
