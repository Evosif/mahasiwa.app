"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CircleHelp, Flame, Menu, Moon, Plus, Search, Sun, Timer, UserRound } from "lucide-react";
import { isAdminPath } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Avatar, avatarTone } from "./Avatar";
import { FlatIcon } from "./FlatIcon";
import { Logo } from "./Logo";
import { NewMaterialButton } from "./NewMaterial";
import { toggleTheme } from "./ThemeToggle";
import { TimerIcon, toggleFocusTimer, useFocusTimer } from "./FocusTimer";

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
const menuItem = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] text-ink transition-colors hover:bg-raised active:bg-raised";

/**
 * Bar atas desktop (redesign 2026-12-18, referensi pemilik: Quizlet). Kiri: ☰ (lebarkan/ciutkan sidebar, pengganti
 * tombol "Disematkan") + logo; tengah: kotak cari (→ /cari); kanan: Timer Fokus, pil streak, tombol + (Materi Baru),
 * dan foto profil berisi menu Profil, Bantuan, Mode Gelap. Menyatu dengan latar halaman (tanpa garis), seperti
 * sidebar di bawahnya. HP/tablet tetap memakai tombol ☰ mengambang + laci (Sidebar.tsx).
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
  const timer = useFocusTimer();
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const hot = streak >= HOT_STREAK;

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <header className="no-print fixed inset-x-0 top-0 z-30 hidden h-16 items-center gap-4 bg-paper pl-4 pr-5 lg:flex">
      <div className="flex w-[216px] shrink-0 items-center gap-2">
        <button onClick={togglePin} aria-label="Lebarkan atau ciutkan menu" title="Lebarkan atau ciutkan menu" className={iconBtn}>
          <Menu className="size-[22px]" strokeWidth={1.8} />
        </button>
        {/* Di aplikasi pengguna logo hanya tampilan (tidak bisa diklik); di area admin tetap tautan ke /admin */}
        <Logo href={adminArea ? "/admin" : null} />
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        {!adminArea && (
          <form action="/cari" role="search" className="w-full max-w-[560px]">
            <label className="relative block">
              <span className="sr-only">Cari materi atau konsep</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.8} />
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
        {adminArea ? (
          <Link href="/dashboard" className="press flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-muted transition-colors hover:bg-raised hover:text-ink">
            <ArrowLeft className="size-[18px]" strokeWidth={1.8} /> Kembali ke aplikasi
          </Link>
        ) : (
          <>
            {/* Timer fokus: diam = ikon; berjalan = cincin progres + sisa waktu */}
            <button
              onClick={toggleFocusTimer}
              aria-expanded={timer.open}
              aria-label={timer.active ? `Timer ${timer.label.toLowerCase()}, ${timer.time}` : "Timer fokus"}
              title="Timer fokus"
              className={cn(
                "press flex h-10 shrink-0 items-center gap-2 rounded-full transition-colors hover:bg-raised",
                timer.active ? "px-3 text-sm font-semibold tabular-nums text-primary" : "w-10 justify-center text-ink",
                timer.open && "bg-raised",
              )}
            >
              {timer.active ? <TimerIcon t={timer} className="size-5" /> : <Timer className="size-[21px]" strokeWidth={1.8} />}
              {timer.active && timer.time}
            </button>
            <Link
              href="/streak"
              aria-label={`Streak ${streak} hari`}
              title="Streak"
              className="press flex h-10 items-center gap-1.5 rounded-full px-3 text-[15px] font-bold tabular-nums text-ink transition-colors hover:bg-raised"
            >
              {hot ? <FlatIcon name="flame" className="size-[22px]" /> : <Flame className={cn("size-5", streakActive ? "text-primary" : "text-muted")} strokeWidth={1.8} />}
              {streak}
            </Link>
            <NewMaterialButton className="btn-3d ml-1 grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
              <Plus className="size-5" strokeWidth={2.6} />
              <span className="sr-only">Materi Baru</span>
            </NewMaterialButton>
          </>
        )}

        <div ref={box} className="relative ml-1.5">
          <button onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu} aria-label="Menu akun" className="press block rounded-full">
            <Avatar id={user.id} name={user.name} v={user.avatarAt} className={cn("size-10 text-[15px]", avatarTone(user.id))} />
          </button>
          {menu && (
            <div role="menu" className="animate-in absolute right-0 top-full z-40 mt-2 w-60 overscroll-contain rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/10">
              <p className="truncate px-3 pb-2 pt-1.5 text-sm font-semibold">{user.name}</p>
              <Link role="menuitem" href="/profil" onClick={() => setMenu(false)} className={menuItem}>
                <UserRound className="size-[18px] text-muted" strokeWidth={1.8} /> Profil
              </Link>
              <Link role="menuitem" href="/bantuan" onClick={() => setMenu(false)} className={menuItem}>
                <CircleHelp className="size-[18px] text-muted" strokeWidth={1.8} /> Bantuan
              </Link>
              <button role="menuitem" onClick={() => toggleTheme()} className={menuItem}>
                <Sun className="hidden size-[18px] text-muted dark:block" strokeWidth={1.8} />
                <Moon className="size-[18px] text-muted dark:hidden" strokeWidth={1.8} />
                <span className="hidden dark:inline">Mode Terang</span>
                <span className="dark:hidden">Mode Gelap</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
