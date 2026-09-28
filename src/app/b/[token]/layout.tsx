import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

// Tautan berbagi bersifat pribadi: jangan diindeks mesin pencari
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Kerangka halaman catatan yang dibagikan (tanpa sidebar; bisa dibuka tanpa akun). */
export default async function SharedLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="app-glow min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-card/85 backdrop-blur">
        <div className="mx-auto flex max-w-[880px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo href={session ? "/dashboard" : "/"} />
          <div className="flex items-center gap-1.5">
            <ThemeToggle compact className="rounded-full p-2.5 text-muted hover:bg-raised hover:text-ink" />
            <Link
              href={session ? "/dashboard" : "/register"}
              className="btn-3d rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary sm:px-5"
            >
              {session ? "Dashboard" : "Coba gratis"}
            </Link>
          </div>
        </div>
      </header>
      <main className="page-enter mx-auto max-w-[880px] px-4 pb-20 pt-6 sm:px-6 sm:pt-10">{children}</main>
    </div>
  );
}
