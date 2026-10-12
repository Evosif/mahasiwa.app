import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

/** Kerangka halaman hukum (Kebijakan Privasi, Ketentuan Layanan): bisa dibuka tanpa akun. */
export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo href={session ? "/dashboard" : "/"} />
          <div className="flex items-center gap-1.5">
            <ThemeToggle className="rounded-full p-2.5 text-muted hover:bg-raised hover:text-ink" />
            <Link href={session ? "/dashboard" : "/register"} className="btn-3d rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary sm:px-5">
              {session ? "Dashboard" : "Coba gratis"}
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl flex-wrap gap-x-5 gap-y-2 px-4 py-6 text-sm text-muted sm:px-6">
          <Link href="/bantuan" className="hover:text-ink">Pusat Bantuan</Link>
          <Link href="/tentang" className="hover:text-ink">Tentang</Link>
          <Link href="/privasi" className="hover:text-ink">Kebijakan Privasi</Link>
          <Link href="/ketentuan" className="hover:text-ink">Ketentuan Layanan</Link>
          <span>© {new Date().getFullYear()} mahasiswa.app</span>
        </div>
      </footer>
    </div>
  );
}
