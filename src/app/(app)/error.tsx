"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button, IconChip } from "@/components/ui";

/** Error di dalam aplikasi: sidebar tetap tampil, isi halaman diganti pesan ramah + tombol coba lagi. */
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-line bg-card px-6 py-14 text-center">
      <IconChip tone="danger" className="size-14">
        <AlertTriangle className="size-6" />
      </IconChip>
      <h1 className="mt-4 text-xl font-bold">Ada yang tidak beres</h1>
      <p className="mt-1.5 max-w-md text-sm text-muted">
        Halaman ini gagal dimuat, mungkin karena koneksi atau server sedang sibuk. Coba lagi sebentar; materi dan progresmu tetap aman.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button className="rounded-2xl" onClick={() => retry()}>
          <RotateCw className="size-4" /> Coba lagi
        </Button>
        <Link href="/dashboard" className="inline-flex items-center rounded-2xl border border-line px-5 py-2.5 text-sm font-semibold hover:bg-raised pointer-coarse:min-h-[44px]">
          Ke Dashboard
        </Link>
      </div>
      {error.digest && <p className="mt-5 text-xs text-muted">Kode kesalahan: {error.digest}</p>}
    </div>
  );
}
