"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CircleHelp, Flame, Menu, Moon, Sun, Timer, X } from "lucide-react";
import { ADMIN_NAV, MATERIAL_NAV, NAV, activeHref, adminActiveHref, isAdminPath, materialRoute } from "@/lib/nav";
import { useCurrentChapter } from "@/lib/current-chapter";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { FlatIcon } from "./FlatIcon";
import { toggleTheme } from "./ThemeToggle";
import { ChapterFileIcon } from "./NoteIcons";
import { TimerIcon, openFocusTimer, toggleFocusTimer, useFocusTimer } from "./FocusTimer";
import { HOT_STREAK } from "./TopBar";

type Props = { streak: number; streakActive: boolean; admin?: boolean; adminCounts?: Record<string, number> };

// Halaman belajar: pil streak di HP disembunyikan supaya fokus ke isi
const STUDY_PAGES = ["/materi", "/kuis", "/flashcard"];

/**
 * Sidebar sengaja tenang: ikon garis satu warna (pemilik menolak ikon berwarna di semua menu: "over banget,
 * overwhelming"). Warna hanya untuk keadaan khusus: ikon Streak jadi api berwarna saat streak ≥ HOT_STREAK hari.
 *
 * Desktop (redesign 2026-12-18, referensi pemilik: Quizlet): sidebar berada DI BAWAH bar atas (TopBar.tsx), menyatu
 * dengan latar halaman tanpa garis. Menu di atas; Timer Fokus, Bantuan, Mode Gelap tetap di bagian bawah seperti dulu
 * (pemilik: "tetap ada timer dan lain lain seperti sebelumnya dibawahnya"). Lebarkan/ciutkan = ☰ di bar atas;
 * diciutkan = rail ikon 72px. HP/tablet: tombol ☰ mengambang + laci (tidak berubah).
 */
function HotFlame({ className }: { className?: string }) {
  return <FlatIcon name="flame" className={className} />;
}

// Fokus keyboard ditandai latar, bukan garis oranye (garis terpotong tepi sidebar)
// Laci HP/tablet
const item = "flex h-[40px] w-full items-center gap-3 whitespace-nowrap rounded-[16px] px-[12px] text-[14px] transition-colors focus-visible:outline-none pointer-coarse:min-h-[44px]";
// Sidebar desktop: baris 44px, ikon 22px bergaris tebal, pusat ikon di x = 36px (sejajar ☰ di bar atas & di rail 72px)
// Saat diciutkan jadi rail ikon: ikon di tengah baris (tanpa padding kiri, bukan 13px + ruang sisa di kanan)
const deskItem = "flex h-[44px] w-full items-center gap-[14px] whitespace-nowrap rounded-2xl px-[13px] text-[15px] font-medium transition-colors focus-visible:outline-none collapsed:justify-center collapsed:px-0";
// Baris menu: saat ditekan latarnya menyala (baris daftar tidak mengecil seperti tombol). Ikon & teks diam = ink/80
// (abu "muted" membuat ikon tebal pun terlihat kurus/pudar).
const idle = "text-ink/80 hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink active:bg-raised active:text-ink";
const on = "bg-primary-soft font-semibold text-primary";
// Teks yang disembunyikan saat sidebar diciutkan jadi rail ikon
const label = "collapsed:hidden";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; badge?: number };

/** `eager` = menu utama: prefetch penuh + ikon 20px (sub-menu & admin 18px). */
function NavList({ items, active, onPick, rail, eager }: { items: readonly NavItem[]; active: string | null; onPick?: () => void; rail?: boolean; eager?: boolean }) {
  return (
    <nav className="space-y-[4px]">
      {items.map((n) => {
        const hit = active === n.href;
        return (
          <Link key={n.href} href={n.href} prefetch={eager ? true : undefined} onClick={onPick} title={n.label} aria-current={hit ? "page" : undefined} className={cn(rail ? deskItem : item, hit ? on : idle)}>
            {/* desktop: semua ikon 22px bergaris tebal; laci HP: menu utama 20px, sisanya 18px */}
            <n.icon className={cn("shrink-0", rail ? "size-[22px]" : eager ? "size-5" : "size-[18px]")} strokeWidth={rail || eager ? 2.2 : 2} />
            <span className={cn("min-w-0 flex-1 truncate", rail && label)}>{n.label}</span>
            {!!n.badge && (
              <span className={cn("rounded-full bg-danger-soft px-2 py-px text-[11px] font-semibold tabular-nums text-danger", rail && label)} aria-label={`${n.badge} belum ditangani`}>
                {n.badge > 99 ? "99+" : n.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu area admin: kelompok Analisa / Kelola / Sistem (lihat ADMIN_NAV). */
function AdminNav({ active, counts, onPick, rail }: { active: string | null; counts?: Record<string, number>; onPick?: () => void; rail?: boolean }) {
  return (
    <>
      {ADMIN_NAV.map((g, i) => (
        <div key={g.title} className={cn(i > 0 && "mt-5")}>
          <p className={cn("mb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-muted", rail ? cn("px-[14px]", label) : "px-3")}>{g.title}</p>
          {/* Tanpa prefetch penuh: tiap halaman admin menjalankan hitungan berat */}
          <NavList items={g.items.map((n) => ({ ...n, badge: counts?.[n.href] }))} active={active} onPick={onPick} rail={rail} />
        </div>
      ))}
    </>
  );
}

export function Sidebar({ streak, streakActive, admin, adminCounts }: Props) {
  const pathname = usePathname();
  // Area admin punya menu sendiri (terpisah dari menu belajar)
  const adminArea = !!admin && isAdminPath(pathname);
  // Di dalam satu materi muncul menu "Materi" (Bab, Flashcards, …); yang disorot menu itu, bukan Dashboard.
  const mat = materialRoute(pathname);
  const notes: NavItem[] = mat ? MATERIAL_NAV.map((n) => ({ ...n, href: `/materi/${mat.id}${n.slug ? `/${n.slug}` : ""}` })) : [];
  let activeNote = mat ? (notes.find((_, i) => MATERIAL_NAV[i].slug === mat.section)?.href ?? null) : null;
  // Saat membaca bab, judul bab muncul tepat di bawah "Bab" dan dialah yang disorot
  const chapter = useCurrentChapter();
  if (mat && chapter?.href === pathname) {
    notes.splice(1, 0, { href: chapter.href, label: chapter.title, icon: ChapterFileIcon });
    activeNote = chapter.href;
  }
  const active = mat ? null : activeHref(pathname);
  const adminActive = adminArea ? adminActiveHref(pathname) : null;
  const studying = STUDY_PAGES.some((p) => pathname === p || pathname.startsWith(p + "/")) || pathname.startsWith("/ujian/");
  // Tidak ada menu "Admin" di menu utama (permintaan pemilik 2026-09-28): admin membuka /admin dengan mengetik alamatnya
  const items: NavItem[] = NAV.map((n) => (n.href === "/streak" && streak >= HOT_STREAK ? { ...n, icon: HotFlame } : n));
  const [open, setOpen] = useState(false);
  const [tucked, setTucked] = useState(false);
  const timer = useFocusTimer();

  // HP: tombol menu mengambang disembunyikan saat menggulir ke bawah (tidak menutupi tulisan),
  // muncul lagi saat menggulir ke atas atau kembali ke puncak halaman.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 16) {
        setTucked(false);
        last = y;
        return;
      }
      if (Math.abs(y - last) < 8) return;
      setTucked(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Desktop: di bawah bar atas, menyatu dengan latar; ☰ di bar atas menciutkannya jadi rail ikon */}
      <aside className="app-sidebar no-print fixed bottom-0 left-0 top-16 z-30 hidden w-[240px] flex-col bg-paper transition-[width] duration-200 lg:flex collapsed:w-[72px]">
        <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden px-3 pb-4 pt-1">
          {adminArea ? (
            <AdminNav active={adminActive} counts={adminCounts} rail />
          ) : (
            <>
              <NavList items={items.slice(0, 3)} active={active} rail eager />
              <div className="mx-[14px] my-3 h-px bg-line" />
              <NavList items={items.slice(3)} active={active} rail eager />
              {mat && (
                <>
                  <div className="mx-[14px] my-3 h-px bg-line" />
                  <p className={cn("mb-2 px-[14px] text-[11px] font-semibold uppercase tracking-[0.1em] text-muted", label)}>Materi</p>
                  <NavList items={notes} active={activeNote} rail />
                </>
              )}
            </>
          )}
        </div>
        <div className="mx-[26px] h-px shrink-0 bg-line" />
        <div className="shrink-0 space-y-1 px-3 pb-4 pt-3">
          {adminArea && (
            <Link href="/dashboard" title="Kembali ke aplikasi" className={cn(deskItem, idle)}>
              <ArrowLeft className="size-[22px] shrink-0" strokeWidth={2.2} />
              <span className={label}>Kembali ke aplikasi</span>
            </Link>
          )}
          {/* Timer fokus selalu di sini (semua halaman), bukan mengambang di atas isi; panelnya muncul di samping */}
          <button
            hidden={adminArea}
            onClick={toggleFocusTimer}
            title={`Timer fokus · ${timer.time}`}
            aria-expanded={timer.open}
            className={cn(deskItem, timer.open ? "bg-raised text-ink" : timer.active ? "text-primary hover:bg-raised" : idle)}
          >
            {timer.active ? <TimerIcon t={timer} className="size-[22px] shrink-0" /> : <Timer className="size-[22px] shrink-0" strokeWidth={2.2} />}
            <span className={cn("min-w-0 flex-1 truncate text-left", label)}>{timer.label}</span>
            <span className={cn("text-[13px] tabular-nums", timer.active ? "font-semibold" : "text-muted", label)}>{timer.time}</span>
          </button>
          {/* Pusat Bantuan = halaman publik /bantuan (bisa juga dibuka tanpa akun) */}
          <Link href="/bantuan" hidden={adminArea} title="Bantuan" className={cn(deskItem, idle)}>
            <CircleHelp className="size-[22px] shrink-0" strokeWidth={2.2} />
            <span className={label}>Bantuan</span>
          </Link>
          <button onClick={toggleTheme} title="Ganti tema" className={cn(deskItem, idle)}>
            <Sun className="hidden size-[22px] shrink-0 dark:block" strokeWidth={2.2} />
            <Moon className="size-[22px] shrink-0 dark:hidden" strokeWidth={2.2} />
            <span className={label}>
              <span className="hidden dark:inline">Mode Terang</span>
              <span className="dark:hidden">Mode Gelap</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile: tombol menu + laci */}
      <header
        className={cn(
          "no-print pointer-events-none sticky top-0 z-30 flex items-center justify-between px-4 py-3 transition-transform duration-200 lg:hidden",
          tucked && !open && "-translate-y-full",
        )}
      >
        <button
          onClick={() => setOpen(true)}
          aria-label={timer.active ? `Buka menu (timer ${timer.label.toLowerCase()}, ${timer.time})` : "Buka menu"}
          className="pointer-events-auto relative grid size-11 pointer-coarse:size-[44px] place-items-center rounded-xl border border-line bg-card text-ink shadow-sm"
        >
          <Menu className="size-5" />
          {/* Tanda timer berjalan (cincin progres); rinciannya di laci, tanpa pil yang menutupi isi */}
          {timer.active && (
            <span className="absolute -right-1.5 -top-1.5 grid size-[22px] place-items-center rounded-full border border-line bg-card">
              <TimerIcon t={timer} className="size-4" />
            </span>
          )}
        </button>
        {/* Di halaman belajar (materi, kuis, flashcard, hasil prediksi) pil streak disembunyikan agar tidak menutupi isi */}
        {!studying && !adminArea && (
          <Link href="/streak" className={cn("pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1.5 text-sm font-bold shadow-sm", streakActive ? "text-primary" : "text-muted")}>
            {streak >= HOT_STREAK ? <FlatIcon name="flame" className="size-[18px]" /> : <Flame className="size-4" />} {streak}
          </Link>
        )}
      </header>

      <div
        className={cn("fixed inset-0 z-40 bg-black/50 transition-opacity lg:hidden", open ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[82vw] flex-col bg-card shadow-2xl transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={cn("flex items-center justify-between px-5 pt-5", adminArea ? "pb-6" : "pb-8")}>
          <Logo href={adminArea ? "/admin" : null} className="text-base" />
          <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        {adminArea ? (
          <div className="sidebar-scroll min-h-0 flex-1 px-3 pb-2">
            <AdminNav active={adminActive} counts={adminCounts} onPick={() => setOpen(false)} />
          </div>
        ) : (
          <>
            <p className="mb-2 px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Menu</p>
            <div className="sidebar-scroll min-h-0 flex-1 px-3 pb-2">
              <NavList items={items} active={active} onPick={() => setOpen(false)} eager />
              {mat && (
                <>
                  <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Materi</p>
                  <NavList items={notes} active={activeNote} onPick={() => setOpen(false)} />
                </>
              )}
            </div>
          </>
        )}
        <div className="mx-3 h-px shrink-0 bg-line" />
        <div className="shrink-0 space-y-1 px-3 py-3">
          {adminArea && (
            <Link href="/dashboard" onClick={() => setOpen(false)} className={cn(item, idle)}>
              <ArrowLeft className="size-[18px] shrink-0" strokeWidth={1.6} /> Kembali ke aplikasi
            </Link>
          )}
          <button hidden={adminArea} onClick={() => { setOpen(false); openFocusTimer(); }} className={cn(item, timer.active ? "text-primary hover:bg-raised" : idle)}>
            <TimerIcon t={timer} className="size-[18px] shrink-0" />
            <span className="min-w-0 flex-1 truncate text-left">{timer.label}</span>
            <span className={cn("text-[13px] tabular-nums", timer.active ? "font-semibold" : "text-muted")}>{timer.time}</span>
          </button>
          <Link href="/bantuan" hidden={adminArea} onClick={() => setOpen(false)} className={cn(item, idle)}>
            <CircleHelp className="size-[18px] shrink-0" strokeWidth={1.6} /> Bantuan
          </Link>
          <button onClick={toggleTheme} className={cn(item, idle)}>
            <Sun className="hidden size-[18px] shrink-0 dark:block" strokeWidth={1.6} />
            <Moon className="size-[18px] shrink-0 dark:hidden" strokeWidth={1.6} />
            <span className="hidden dark:inline">Mode Terang</span>
            <span className="dark:hidden">Mode Gelap</span>
          </button>
        </div>
      </aside>
    </>
  );
}
