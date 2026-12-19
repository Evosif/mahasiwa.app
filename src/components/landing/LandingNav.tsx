"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

const LINKS: NavLink[] = [
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#fitur", label: "Fitur" },
  { href: "#ujian", label: "Soal Ujian" },
  { href: "#faq", label: "FAQ" },
];

/**
 * Bilah tipis saat menggulir ke BAWAH, tinggi lagi saat menggulir ke ATAS (dan selalu tinggi di paling atas).
 * Arah dihitung dari jarak kumulatif > 6px supaya tidak berkedip karena gulir kecil / inersia trackpad.
 */
function useShortBar() {
  const [short, setShort] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const d = y - last;
      if (y <= 12) {
        setShort(false);
        last = y;
      } else if (Math.abs(d) > 6) {
        setShort(d > 0);
        last = y;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // dibuka di tengah halaman (muat ulang / tautan #bagian): langsung tipis
    raf = requestAnimationFrame(() => {
      raf = 0;
      last = window.scrollY;
      if (last > 12) setShort(true);
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return short;
}

// Tombol Masuk/Dashboard. Ukuran ditulis di pemakaian (cn() hanya clsx, tanpa tailwind-merge): bilah tinggi = 38px + alas
// 3D 3px, bilah pendek = pil kecil 30px + alas 2px (alas diatur .landing-bar[data-short] di globals.css). mb-* membuat
// tombol beserta alasnya tepat di tengah bilah; after: memperluas area sentuh jadi ±44px tanpa membesarkan tampilan.
const btn = "relative items-center justify-center rounded-full font-semibold after:absolute after:rounded-full";
const primaryBtn = cn(btn, "btn-3d inline-flex bg-primary text-on-primary hover:brightness-105");
const navLink = "rounded-full px-3 py-2 text-[14.5px] font-medium text-muted transition-colors hover:text-primary";

type Props = {
  signedIn: boolean;
  /** Tautan di tengah (bawaan: bagian landing page) */
  links?: NavLink[];
  label?: string;
  /** Tujuan logo */
  home?: string;
  /** Tombol tema. Landing tanpa tombol ini karena selalu terang (LightOnly); Pusat Bantuan memakainya */
  theme?: boolean;
  /** Latar bilah = latar halaman supaya menyatu (landing `bg-card`, Pusat Bantuan `bg-paper`) */
  surface?: string;
};

/**
 * Header landing page: bilah selebar layar (baris 82px, isi `max-w-[110rem]`, `lg:px-16`) berlatar kartu, menyatu
 * dengan halaman seperti bilah atas Dashboard (tanpa garis/bayangan). Saat digulir ke bawah bilahnya MENIPIS dengan
 * halus (82 → 48px, HP 72 → 48px; tombol Masuk/Dashboard ikut jadi pil kecil 30px), saat digulir ke atas tinggi lagi; bentuk, lebar dan isinya tidak berubah
 * (pemilik 2026-12-19: tampilan atas "sudah bagus, jangan diubah sama sekali", kapsul kaca saat digulir dihapus,
 * "ketika scroll navbar yang awalnya panjang itu otomatis memendek", "scroll keatas lagi navbarnya jadi tinggi lagi").
 * Tautan tetap di tengah. HP tanpa hamburger. Dipakai juga oleh Pusat Bantuan (HelpHeader) dengan tautan kategori +
 * tombol tema.
 */
export function LandingNav({ signedIn, links = LINKS, label = "Bagian halaman", home = "/", theme, surface = "bg-card" }: Props) {
  const short = useShortBar();

  return (
    // Header `fixed` yang tingginya ikut menyusut bersama bilah; ruang di halaman dijaga pengganjal setinggi bilah penuh,
    // jadi isi tidak bergeser. (Dulu header sticky setinggi bilah penuh dengan sisa transparan di bawah bilah pendek:
    // di layar berskala 125% tepi kotak itu jatuh di setengah piksel dan tampak sebagai garis di batas navbar panjang.)
    <>
    <div aria-hidden className="h-[72px] sm:h-[82px]" />
    <header className="fixed inset-x-0 top-0 z-30">
      <div data-short={short || undefined} className={cn("landing-bar", surface, short ? "h-12" : "h-[72px] sm:h-[82px]")}>
      <div className="relative mx-auto flex h-full max-w-[110rem] items-center gap-3 px-5 lg:px-16">
        {/* Kiri & kanan sama-sama flex-1 supaya tautan tepat di tengah */}
        <div className="flex flex-1 items-center">
          <Logo href={home} />
        </div>

        <nav aria-label={label} className="hidden items-center gap-0.5 lg:flex">
          {links.map((l) =>
            // Tautan ke bagian di halaman yang sama = <a> biasa; ke halaman lain (kategori bantuan dari artikel) = Link
            l.href.startsWith("#") ? (
              <a key={l.href} href={l.href} className={navLink}>
                {l.label}
              </a>
            ) : (
              <Link key={l.href} href={l.href} className={navLink}>
                {l.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-2">
          {/* HP: mulai 360px (logo + tema + "Masuk" muat); tombol "Dashboard" lebih panjang, jadi baru mulai 400px */}
          {theme && (
            <div className={signedIn ? "hidden min-[400px]:block" : "hidden min-[360px]:block"}>
              <ThemeToggle className="size-10 rounded-full text-muted transition-colors hover:bg-raised hover:text-ink" />
            </div>
          )}
          {/* Satu tombol saja seperti pelajarin.ai; daftar lewat tombol besar di hero (halaman Masuk juga punya Google & tautan Daftar).
              Tanpa ikon panah: "Dashboard →" dinilai pemilik "aneh banget"; tombol landing hanya berisi teks */}
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className={cn(
              primaryBtn,
              short ? "mb-[2px] h-[30px] px-4 text-[13px] after:-inset-[7px]" : "mb-[3px] h-[38px] px-5 text-[14px] after:-inset-[3px]",
            )}
          >
            {signedIn ? "Dashboard" : "Masuk"}
          </Link>
        </div>
      </div>
      </div>
    </header>
    </>
  );
}
