"use client";

import { useLayoutEffect } from "react";

/**
 * Landing page selalu tema terang, apa pun pilihan tema pengguna (ilustrasinya digambar untuk latar putih; versi gelap
 * dinilai pemilik "jelek"). Saat halaman dimuat langsung, kuncinya sudah dipasang skrip di src/app/layout.tsx sebelum
 * halaman tampil; komponen ini mengurus pindah halaman tanpa muat ulang: memasang kunci saat masuk ke landing dan
 * melepasnya saat keluar, supaya halaman lain kembali ke tema pilihan pengguna.
 * Hanya untuk landing: semua halaman lain (termasuk Masuk & Daftar) harus ikut tema pengguna.
 */
export function LightOnly() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.themeLock = "light";
    window.__mhsApplyDisplay?.();
    return () => {
      delete root.dataset.themeLock;
      window.__mhsApplyDisplay?.();
    };
  }, []);
  return null;
}
