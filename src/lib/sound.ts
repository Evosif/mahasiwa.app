"use client";

import { KEYS } from "./display";

/**
 * Efek suara latihan (gaya aplikasi belajar seperti Duolingo), dibuat langsung dengan Web Audio: tidak ada berkas
 * audio yang diunduh. Bisa dimatikan di Profil → Pengaturan Tampilan → "Efek suara" (localStorage `mhs_sound`).
 * Bunyinya pendek dan pelan supaya tidak mengganggu saat belajar di tempat umum.
 */
export type SoundKind = "benar" | "salah" | "selesai" | "target";

let ctx: AudioContext | null = null;

function enabled() {
  try {
    return localStorage.getItem(KEYS.sound) !== "off";
  } catch {
    return true;
  }
}

function audio() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Satu nada dengan naik-turun volume halus (tanpa bunyi "klik"). */
function note(ac: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = "sine", volume = 0.12) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const MELODY: Record<SoundKind, [freq: number, start: number, dur: number, type?: OscillatorType][]> = {
  // dua nada naik, cerah
  benar: [
    [784, 0, 0.12, "triangle"],
    [1047, 0.09, 0.2, "triangle"],
  ],
  // satu nada rendah yang turun sedikit, lembut (bukan bunyi "gagal" yang keras)
  salah: [
    [330, 0, 0.14, "sine"],
    [262, 0.1, 0.22, "sine"],
  ],
  // arpeggio pendek saat sesi selesai
  selesai: [
    [523, 0, 0.14, "triangle"],
    [659, 0.11, 0.14, "triangle"],
    [784, 0.22, 0.14, "triangle"],
    [1047, 0.33, 0.32, "triangle"],
  ],
  // target harian tercapai: arpeggio + nada tinggi
  target: [
    [659, 0, 0.12, "triangle"],
    [784, 0.1, 0.12, "triangle"],
    [988, 0.2, 0.12, "triangle"],
    [1319, 0.3, 0.4, "triangle"],
  ],
};

/** Mainkan efek suara (diam bila dimatikan atau peramban tidak mendukung). Getar singkat di HP untuk jawaban salah. */
export function playSound(kind: SoundKind) {
  if (!enabled()) return;
  try {
    const ac = audio();
    if (ac) for (const [freq, start, dur, type] of MELODY[kind]) note(ac, freq, start, dur, type);
    if (kind === "salah") navigator.vibrate?.(60);
  } catch {
    // Efek suara hanya pemanis; kegagalannya tidak boleh mengganggu latihan.
  }
}
