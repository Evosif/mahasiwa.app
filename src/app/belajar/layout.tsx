import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { LandingNav } from "@/components/landing/LandingNav";

/** Kerangka /belajar: halaman publik tanpa sidebar, sama pola dengan Pusat Bantuan (header landing + kaki sederhana). */
export default async function BelajarLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {/* Tautan tengah sengaja kosong (pemilik 2026-10-23: daftar semua panduan "numpuk", 3 tautan pun ditolak).
          Daftar panduan ada di /belajar, breadcrumb tiap artikel, dan "Panduan lain" di akhir artikel.
          `links` WAJIB diisi kosong: bawaannya tautan bagian landing page. */}
      <LandingNav signedIn={!!session} links={[]} label="Panduan belajar" home={session ? "/dashboard" : "/"} theme />
      <main className="flex-1 pb-16 sm:pb-20">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">
          <Logo href={session ? "/dashboard" : "/"} className="text-base text-ink" />
          <nav aria-label="Tautan kaki" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/belajar" className="hover:text-ink">Panduan Belajar</Link>
            <Link href="/bantuan" className="hover:text-ink">Pusat Bantuan</Link>
            <Link href="/tentang" className="hover:text-ink">Tentang</Link>
            <Link href="/privasi" className="hover:text-ink">Kebijakan Privasi</Link>
            <Link href="/ketentuan" className="hover:text-ink">Ketentuan Layanan</Link>
          </nav>
          <p>© {new Date().getFullYear()} mahasiswa.app</p>
        </div>
      </footer>
    </div>
  );
}
