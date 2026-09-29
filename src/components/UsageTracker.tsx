"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const TICK = 5_000; // cek aktif tiap 5 detik
const BEAT = 30_000; // kirim tiap 30 detik
const IDLE = 120_000; // tanpa gerakan/ketikan/gulir 2 menit = dianggap tidak di depan layar

function device() {
  const w = window.innerWidth;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  return w < 640 ? "hp" : touch && w < 1280 ? "tablet" : "desktop";
}

function send(body: Record<string, unknown>) {
  // keepalive: tetap terkirim walau halaman sedang ditutup; text/plain supaya tidak perlu preflight
  fetch("/api/track", { method: "POST", body: JSON.stringify(body), keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
}

/**
 * Mengukur berapa lama pengguna benar-benar belajar (untuk /admin/keterlibatan): hanya menghitung waktu saat tab
 * terlihat dan ada interaksi dalam 2 menit terakhir, lalu mengirim detak ke /api/track. Tanpa isi halaman, hanya bagiannya.
 */
export function UsageTracker() {
  const pathname = usePathname();
  const st = useRef({ sec: 0, lastInput: 0, path: "", viewed: "" });

  useEffect(() => {
    const s = st.current;
    s.lastInput = Date.now();
    const mark = () => {
      s.lastInput = Date.now();
    };
    const flush = () => {
      if (s.sec > 0 && s.path) send({ path: s.path, sec: s.sec, device: device() });
      s.sec = 0;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else mark();
    };
    const inputs = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const;
    for (const e of inputs) document.addEventListener(e, mark, { passive: true, capture: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    const tick = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - s.lastInput < IDLE) s.sec += TICK / 1000;
    }, TICK);
    const beat = setInterval(flush, BEAT);
    return () => {
      flush();
      for (const e of inputs) document.removeEventListener(e, mark, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      clearInterval(tick);
      clearInterval(beat);
    };
  }, []);

  // Pindah halaman: waktu yang terkumpul milik halaman sebelumnya, lalu catat kunjungan halaman baru
  useEffect(() => {
    const s = st.current;
    if (s.viewed === pathname) return;
    if (s.sec > 0 && s.path) send({ path: s.path, sec: s.sec, device: device() });
    s.sec = 0;
    s.path = pathname;
    s.viewed = pathname;
    send({ path: pathname, sec: 0, view: true, device: device(), pwa: window.matchMedia("(display-mode: standalone)").matches });
  }, [pathname]);

  return null;
}
