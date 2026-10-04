"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/bantuan#memulai", label: "Memulai" },
  { href: "/bantuan#materi", label: "Materi" },
  { href: "/bantuan#latihan", label: "Latihan" },
  { href: "/bantuan#akun", label: "Akun" },
];

/**
 * Kepala Pusat Bantuan seperti pelajarin.ai: polos di puncak halaman, lalu jadi pil mengambang begitu digulir.
 * Latar pil hampir solid supaya tulisan di belakangnya tidak tembus. Tinggi total sama di kedua keadaan (mt + py).
 */
export function HelpHeader({ signedIn }: { signedIn: boolean }) {
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const onScroll = () => setFloating(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-30 px-4 sm:px-6">
      <div
        className={cn(
          "mx-auto flex items-center gap-3 border transition-[max-width,margin,padding,background-color,border-color,box-shadow] duration-300",
          floating
            ? "mt-2 max-w-[68rem] rounded-full border-line bg-card/95 py-1.5 pl-4 pr-1.5 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)] backdrop-blur-xl sm:pl-5"
            : "mt-0 max-w-5xl rounded-full border-transparent py-2.5 pl-0 pr-0",
        )}
      >
        <Logo href={signedIn ? "/dashboard" : "/"} />

        <nav aria-label="Kategori bantuan" className="hidden flex-1 items-center justify-center gap-8 text-[15px] text-muted md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="transition-colors hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0">
          <ThemeToggle className="size-10 rounded-full text-muted hover:bg-raised hover:text-ink" />
          <Link href={signedIn ? "/dashboard" : "/login"} className="btn-3d rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-5">
            {signedIn ? "Dashboard" : "Masuk"}
          </Link>
        </div>
      </div>
    </header>
  );
}
