"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Menu, Plus, Search } from "lucide-react";
import { isAdminPath } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Avatar, avatarTone } from "./Avatar";
import { FlatIcon } from "./FlatIcon";
import { Logo } from "./Logo";
import { NewMaterialButton } from "./NewMaterial";

/** Streak segini ke atas: ikon api berwarna (satu-satunya ikon berwarna di kerangka aplikasi). */
export const HOT_STREAK = 7;

/** Lebarkan / ciutkan sidebar desktop (disimpan di localStorage, dibaca skrip di src/app/layout.tsx). */
function togglePin() {
  const el = document.documentElement;
  const next = el.dataset.sidebar === "collapsed" ? "pinned" : "collapsed";
  el.dataset.sidebar = next;
  try {
    localStorage.setItem("sidebar", next);
  } catch {}
}

const iconBtn = "press grid size-10 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-raised";

/**
 * Bar atas desktop (redesign 2026-12-18, referensi pemilik: Quizlet). Kiri: ☰ (lebarkan/ciutkan sidebar, pengganti
 * tombol "Disematkan") + logo; tengah: kotak cari (→ /cari); kanan: pil streak, tombol + (Materi Baru), foto profil
 * (→ Profil). Timer Fokus, Bantuan, Mode Gelap tetap di bawah sidebar (permintaan pemilik). Menyatu dengan latar
 * halaman (tanpa garis), seperti sidebar di bawahnya. HP/tablet tetap memakai tombol ☰ mengambang + laci (Sidebar.tsx).
 */
export function TopBar({
  streak,
  streakActive,
  admin,
  user,
}: {
  streak: number;
  streakActive: boolean;
  admin?: boolean;
  user: { id: string; name: string; avatarAt?: number | null };
}) {
  const pathname = usePathname();
  const adminArea = !!admin && isAdminPath(pathname);
  const hot = streak >= HOT_STREAK;

  return (
    <header className="no-print fixed inset-x-0 top-0 z-30 hidden h-16 items-center gap-4 bg-paper pl-4 pr-5 lg:flex">
      <div className="flex w-[216px] shrink-0 items-center gap-2">
        <button onClick={togglePin} aria-label="Lebarkan atau ciutkan menu" title="Lebarkan atau ciutkan menu" className={iconBtn}>
          <Menu className="size-[22px]" strokeWidth={2.2} />
        </button>
        {/* Di aplikasi pengguna logo hanya tampilan (tidak bisa diklik); di area admin tetap tautan ke /admin */}
        <Logo href={adminArea ? "/admin" : null} />
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        {!adminArea && (
          <form action="/cari" role="search" className="w-full max-w-[560px]">
            <label className="relative block">
              <span className="sr-only">Cari materi atau konsep</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={2.2} />
              <input
                name="q"
                type="search"
                autoComplete="off"
                placeholder="Cari materi atau konsep…"
                className="h-11 w-full rounded-full border-2 border-transparent bg-raised pl-11 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-primary/50 focus:bg-card"
              />
            </label>
          </form>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {!adminArea && (
          <>
            <Link
              href="/streak"
              aria-label={`Streak ${streak} hari`}
              title="Streak"
              className="press flex h-10 items-center gap-1.5 rounded-full px-3 text-[15px] font-bold tabular-nums text-ink transition-colors hover:bg-raised"
            >
              {hot ? <FlatIcon name="flame" className="size-[22px]" /> : <Flame className={cn("size-5", streakActive ? "text-primary" : "text-muted")} strokeWidth={2.2} />}
              {streak}
            </Link>
            {/* Tombol + bulat polos (tanpa alas 3D: di lingkaran, alas dan isinya sama-sama jingga jadi terlihat lonjong).
                Umpan balik tekan dari .press (mengecil 0.97). */}
            <NewMaterialButton className="press ml-1 grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary transition-[filter] hover:brightness-110">
              <Plus className="size-[22px]" strokeWidth={2.4} />
              <span className="sr-only">Materi Baru</span>
            </NewMaterialButton>
          </>
        )}

        <Link href="/profil" aria-label="Profil" title="Profil" className="press ml-1.5 block rounded-full">
          <Avatar id={user.id} name={user.name} v={user.avatarAt} className={cn("size-10 text-[15px]", avatarTone(user.id))} />
        </Link>
      </div>
    </header>
  );
}
