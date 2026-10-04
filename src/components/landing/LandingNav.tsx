"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#fitur", label: "Fitur" },
  { href: "#ujian", label: "Soal Ujian" },
  { href: "#faq", label: "FAQ" },
];

function subscribe(fn: () => void) {
  window.addEventListener("scroll", fn, { passive: true });
  return () => window.removeEventListener("scroll", fn);
}
const scrolled = () => window.scrollY > 12;

// Tombol di kapsul. Tanpa padding: cn() hanya clsx (tanpa tailwind-merge), jadi ditulis di tiap pemakaian.
// Tinggi 38px + alas 3D 3px; mb-[3px] membuat tombol beserta alasnya tepat di tengah kapsul. after: memperluas area
// sentuh jadi 44px tanpa membesarkan tampilan.
const btn =
  "relative mb-[3px] h-[38px] items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition after:absolute after:-inset-[3px] after:rounded-full";
const primaryBtn = cn(btn, "btn-3d inline-flex bg-primary text-on-primary hover:brightness-105");

/**
 * Header landing page, meniru pelajarin.ai: di paling atas bilah transparan selebar layar; setelah digulir isinya menyusut
 * mulus ke tengah di atas kapsul kaca tembus (`.landing-nav` + `.landing-glass` di globals.css). Tautan tetap di tengah.
 * HP tanpa hamburger.
 */
export function LandingNav({ signedIn }: { signedIn: boolean }) {
  const floating = useSyncExternalStore(subscribe, scrolled, () => false);

  return (
    // Tinggi tetap supaya isi halaman tidak bergeser saat header berubah bentuk; area di luar kapsul tetap bisa diklik.
    // flow-root WAJIB: tanpa itu margin atas kapsul "bocor" ke header sticky (margin collapse) sehingga kapsul nempel ke tepi atas.
    <header className="pointer-events-none sticky top-0 z-30 flow-root h-[72px] sm:h-[82px]">
      {/* Kaca kapsul: ukuran tetap = ukuran akhir kapsul, hanya memudar (lihat .landing-glass di globals.css) */}
      <div
        aria-hidden
        className={cn(
          "landing-glass absolute inset-x-0 top-[10px] mx-auto h-[58px] w-[min(60rem,calc(100%-20px))] sm:top-7 sm:h-[62px]",
          floating && "is-floating",
        )}
      />
      <div
        className={cn(
          "landing-nav pointer-events-auto relative mx-auto flex items-center gap-3",
          // Ukuran dari tangkapan layar pelajarin.ai: atas = baris 82px selebar layar; digulir = kapsul ±60rem × 62px, 28px dari tepi atas
          floating
            // Jarak tombol ke tepi kanan = jarak ke tepi atas/bawah (HP 8,5px, desktop 10px) supaya tombol "sejajar" lengkung kapsul
            ? "mt-[10px] h-[58px] max-w-[min(60rem,calc(100%-20px))] pl-[14px] pr-[7.5px] sm:mt-7 sm:h-[62px] sm:pl-6 sm:pr-[9.5px]"
            : "mt-0 h-[72px] max-w-[110rem] px-5 sm:h-[82px] lg:px-16",
        )}
      >
        {/* Kiri & kanan sama-sama flex-1 supaya tautan tepat di tengah (tidak bergeser saat berubah jadi kapsul) */}
        <div className="flex flex-1 items-center">
          <Logo />
        </div>

        <nav aria-label="Bagian halaman" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-full px-3 py-2 text-[14.5px] font-medium text-muted transition-colors hover:text-primary">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-2">
          {/* HP: mulai 360px (logo + tema + "Masuk" muat); tombol "Dashboard →" lebih panjang, jadi baru mulai 400px */}
          <div className={signedIn ? "hidden min-[400px]:block" : "hidden min-[360px]:block"}>
            <ThemeToggle className="size-10 rounded-full text-muted transition-colors hover:bg-raised hover:text-ink" />
          </div>
          {/* Satu tombol saja seperti pelajarin.ai; daftar lewat tombol besar di hero (halaman Masuk juga punya Google & tautan Daftar) */}
          {signedIn ? (
            <Link href="/dashboard" className={cn(primaryBtn, "pl-[18px] pr-3.5")}>
              Dashboard
              <ArrowRight className="size-4" strokeWidth={2.2} />
            </Link>
          ) : (
            <Link href="/login" className={cn(primaryBtn, "px-5")}>
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
