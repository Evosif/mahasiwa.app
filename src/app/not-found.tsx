import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export const metadata = { title: "Halaman tidak ditemukan" };

/** 404 berbahasa Indonesia (menggantikan halaman bawaan Next.js). */
export default function NotFound() {
  return (
    <main className="app-glow grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <Mascot pose="map" size="lg" className="mx-auto" />
        <p className="mt-2 font-display text-6xl font-bold text-primary">404</p>
        <h1 className="mt-2 text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-muted">Mungkin tautannya salah, atau halaman ini sudah dihapus. Materi dan progresmu tetap aman.</p>
        <Link
          href="/dashboard"
          className="btn-3d mt-7 inline-flex items-center justify-center rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </main>
  );
}
