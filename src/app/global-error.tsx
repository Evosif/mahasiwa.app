"use client";

import { useEffect } from "react";
import "./globals.css";

/** Error di layout paling atas: menggantikan seluruh dokumen, jadi harus punya <html> dan <body> sendiri. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  // Tema mengikuti pilihan pengguna/OS (layout utama tidak ikut dirender saat halaman ini aktif). Lewat effect,
  // bukan <script>: halaman ini komponen klien, jadi <script> di dalamnya tidak dijalankan dan React memberi peringatan.
  useEffect(() => {
    try {
      const t = localStorage.getItem("theme");
      document.documentElement.dataset.theme = t === "light" || t === "dark" ? t : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {}
  }, []);

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <title>Terjadi kesalahan · mahasiswa.app</title>
      </head>
      <body className="grid min-h-dvh place-items-center px-6 text-center font-sans">
        <div className="max-w-md">
          <p className="text-5xl font-bold text-primary">Ups!</p>
          <h1 className="mt-3 text-2xl font-bold">mahasiswa.app sedang bermasalah</h1>
          <p className="mt-2 text-muted">Coba muat ulang halaman. Kalau masih gagal, tunggu beberapa menit lalu coba lagi.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="btn-3d mt-7 rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-on-primary"
          >
            Coba lagi
          </button>
          {error.digest && <p className="mt-5 text-xs text-muted">Kode kesalahan: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
