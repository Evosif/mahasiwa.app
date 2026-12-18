"use client";

import { useSyncExternalStore } from "react";

/**
 * Pengaturan tampilan per perangkat (localStorage), dipasang sebagai atribut di <html>
 * oleh skrip di src/app/layout.tsx (window.__mhsApplyDisplay) agar tidak berkedip saat dimuat.
 */
export type ThemePref = "system" | "light" | "dark";
export type TextSize = "sm" | "md" | "lg" | "xl";
export type ReadWidth = "nyaman" | "lebar";
type MotionPref = "auto" | "reduce";
/** Efek suara & getar saat latihan (src/lib/sound.ts); tidak dipasang sebagai atribut <html>. */
type SoundPref = "on" | "off";
export type Display = { theme: ThemePref; text: TextSize; width: ReadWidth; motion: MotionPref; sound: SoundPref };

export const KEYS: Record<keyof Display, string> = { theme: "theme", text: "mhs_text", width: "mhs_width", motion: "mhs_motion", sound: "mhs_sound" };
const DISPLAY_DEFAULTS: Display = { theme: "system", text: "md", width: "nyaman", motion: "auto", sound: "on" };

const listeners = new Set<() => void>();

function read(key: keyof Display): string | null {
  try {
    return localStorage.getItem(KEYS[key]);
  } catch {
    return null;
  }
}

function snapshot() {
  return (Object.keys(KEYS) as (keyof Display)[]).map((k) => read(k) ?? "").join("|");
}

function parse(raw: string): Display {
  if (!raw) return DISPLAY_DEFAULTS;
  const [theme, text, width, motion, sound] = raw.split("|");
  return {
    theme: theme === "light" || theme === "dark" ? theme : "system",
    text: (["sm", "md", "lg", "xl"] as const).find((t) => t === text) ?? DISPLAY_DEFAULTS.text,
    width: width === "lebar" ? "lebar" : "nyaman",
    motion: motion === "reduce" ? "reduce" : "auto",
    sound: sound === "off" ? "off" : "on",
  };
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

declare global {
  interface Window {
    __mhsApplyDisplay?: () => void;
  }
}

/** Simpan satu pengaturan lalu langsung terapkan ke halaman. */
export function setDisplay<K extends keyof Display>(key: K, value: Display[K]) {
  try {
    localStorage.setItem(KEYS[key], String(value));
  } catch {}
  window.__mhsApplyDisplay?.();
  listeners.forEach((fn) => fn());
}

export function useDisplay(): Display {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return parse(raw);
}
