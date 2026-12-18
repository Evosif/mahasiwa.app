"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Flame, Menu, X } from "lucide-react";
import { ADMIN_NAV, MATERIAL_NAV, NAV, activeHref, adminActiveHref, isAdminPath, materialRoute } from "@/lib/nav";
import { useCurrentChapter } from "@/lib/current-chapter";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "./Logo";
import { toggleTheme } from "./ThemeToggle";
import { FlatFolder, FlatIcon, type FlatIconName } from "./FlatIcon";
import { TimerIcon, openFocusTimer, toggleFocusTimer, useFocusTimer } from "./FocusTimer";

type Props = { streak: number; streakActive: boolean; admin?: boolean; adminCounts?: Record<string, number> };

// Halaman belajar: pil streak di HP disembunyikan supaya fokus ke isi
const STUDY_PAGES = ["/materi", "/kuis", "/flashcard"];

/*
 * Redesign 2026-12-18 (moodboard aplikasi belajar): sidebar = permukaan putih (`bg-card`) bergaris 2px supaya terpisah
 * dari konten yang abu muda (`paper`; pemilik: "sidebar terlalu menyatu sama kontennya"). Menu utama = baris tebal
 * dengan ikon flat 28px, menu Materi & baris bawah = baris ringkas dengan ikon flat 22px; menu aktif = kotak jingga
 * lembut bergaris tepi. Menu admin tetap ikon garis. Pusat ikon semua baris sejajar di x = 31px (rail 62px).
 * Fokus keyboard ditandai latar, bukan garis oranye (garis terpotong tepi sidebar).
 */
const row = "flex w-full items-center gap-3 whitespace-nowrap rounded-2xl border-2 transition-colors focus-visible:outline-none";
const big = "h-[48px] px-[9px] text-[15px] font-bold";
const sub = "h-[40px] text-[14px] font-semibold pointer-coarse:min-h-[44px]";
// baris ringkas berikon flat 22px / berikon garis 18px (admin): padding beda supaya pusat ikon tetap di x = 31px
const item = cn(row, sub, "px-[12px]");
const lineItem = cn(row, sub, "px-[14px]");
// Baris menu: saat ditekan latarnya menyala (baris daftar tidak mengecil seperti tombol)
const idle = "border-transparent text-muted hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink active:bg-raised active:text-ink";
const on = "border-primary/40 bg-primary-soft text-primary";
// Tombol "Disematkan" = sakelar, bukan halaman: hanya latar jingga lembut (tanpa garis tepi menu aktif)
const pinOn = "border-transparent bg-primary-soft text-primary";

/** Ikon flat menu utama (warna tetap di kedua tema). */
const FLAT: Record<string, React.ReactNode> = {
  "/dashboard": <FlatIcon name="grid" className="size-[28px]" />,
  "/mata-kuliah": <FlatFolder tone="blue" className="size-[28px]" />,
  "/ujian": <FlatIcon name="exam" className="size-[28px]" />,
  "/leaderboard": <FlatIcon name="trophy" className="size-[28px]" />,
  "/streak": <FlatIcon name="flame" className="size-[28px]" />,
  "/profil": <FlatIcon name="user" className="size-[28px]" />,
};
/** Ikon flat menu Materi per slug (urutan & label tetap dari MATERIAL_NAV). */
const MATERIAL_FLAT: Record<string, FlatIconName> = {
  "": "book",
  mindmap: "mindmap",
  istilah: "term",
  tutor: "chat",
  flashcard: "cards",
  kuis: "quiz",
  prediksi: "exam",
  ringkasan: "bolt",
  dokumen: "doc",
};
const sm = (name: FlatIconName) => <FlatIcon name={name} className="size-[22px]" />;
// Teks yang disembunyikan saat sidebar diciutkan (muncul lagi saat di-hover)
const label = "transition-opacity duration-200 collapsed:opacity-0 collapsed:group-hover/side:opacity-100";
const brand = "flex shrink-0 items-center gap-[14px] whitespace-nowrap px-[18px] pt-4 font-display text-[17px] font-bold text-ink";

/** Sematkan / ciutkan sidebar desktop; disimpan di localStorage. */
function togglePin() {
  const el = document.documentElement;
  const next = el.dataset.sidebar === "collapsed" ? "pinned" : "collapsed";
  el.dataset.sidebar = next;
  try {
    localStorage.setItem("sidebar", next);
  } catch {}
}

type NavItem = { href: string; label: string; flat?: React.ReactNode; icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>; badge?: number };

function NavList({ items, active, onPick, rail, eager, main }: { items: readonly NavItem[]; active: string | null; onPick?: () => void; rail?: boolean; eager?: boolean; main?: boolean }) {
  return (
    <nav className={main ? "space-y-[6px]" : "space-y-[4px]"}>
      {items.map((n) => {
        const hit = active === n.href;
        return (
          <Link
            key={n.href}
            href={n.href}
            prefetch={eager ? true : undefined}
            onClick={onPick}
            title={n.label}
            aria-current={hit ? "page" : undefined}
            className={cn(main ? cn(row, big) : n.flat ? item : lineItem, hit ? on : idle)}
          >
            {main ? FLAT[n.href] : (n.flat ?? (n.icon && <n.icon className="size-[18px] shrink-0" strokeWidth={1.8} />))}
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
          <p className={cn("mb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-muted", rail ? cn("px-[12px]", label) : "px-3")}>{g.title}</p>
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
  const notes: NavItem[] = mat
    ? MATERIAL_NAV.map((n) => ({ label: n.label, href: `/materi/${mat.id}${n.slug ? `/${n.slug}` : ""}`, flat: sm(MATERIAL_FLAT[n.slug]) }))
    : [];
  let activeNote = mat ? (notes.find((_, i) => MATERIAL_NAV[i].slug === mat.section)?.href ?? null) : null;
  // Saat membaca bab, judul bab muncul tepat di bawah "Bab" dan dialah yang disorot
  const chapter = useCurrentChapter();
  if (mat && chapter?.href === pathname) {
    notes.splice(1, 0, { href: chapter.href, label: chapter.title, flat: sm("page") });
    activeNote = chapter.href;
  }
  const active = mat ? null : activeHref(pathname);
  const adminActive = adminArea ? adminActiveHref(pathname) : null;
  const studying = STUDY_PAGES.some((p) => pathname === p || pathname.startsWith(p + "/")) || pathname.startsWith("/ujian/");
  // Tidak ada menu "Admin" di menu utama (permintaan pemilik 2026-09-28): admin membuka /admin dengan mengetik alamatnya
  const items: NavItem[] = NAV.map((n) => ({ href: n.href, label: n.label }));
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
      {/* Desktop — bisa diciutkan jadi ikon saja, melebar lagi saat di-hover */}
      <aside className="app-sidebar group/side fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col overflow-hidden border-r-2 border-line bg-card transition-[width] duration-200 lg:flex collapsed:w-[62px] collapsed:hover:w-[240px]">
        {/* Di aplikasi pengguna logo hanya tampilan (tidak bisa diklik); di area admin tetap tautan ke /admin */}
        {adminArea ? (
          <Link href="/admin" className={cn(brand, "pb-8")}>
            <LogoMark className="size-7 shrink-0" />
            <span className={label}>mahasiswa.app</span>
          </Link>
        ) : (
          <div className={cn(brand, "cursor-default select-none pb-8")}>
            <LogoMark className="size-7 shrink-0" />
            <span className={label}>mahasiswa.app</span>
          </div>
        )}
        {adminArea ? (
          <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden px-[6px] pb-2">
            <AdminNav active={adminActive} counts={adminCounts} rail />
          </div>
        ) : (
          <>
            {/* Tanpa label "Menu": daftar ikon berwarna sudah jelas sebagai menu (lebih sedikit kata) */}
            <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden px-[6px] pb-2">
              <NavList items={items} active={active} rail eager main />
              {mat && (
                <>
                  <p className={cn("mb-2 mt-6 px-[16px] text-[11px] font-bold uppercase tracking-[0.1em] text-muted", label)}>Materi</p>
                  <NavList items={notes} active={activeNote} rail />
                </>
              )}
            </div>
          </>
        )}
        <div className="mx-[6px] h-[2px] shrink-0 rounded-full bg-line" />
        <div className="shrink-0 space-y-[4px] px-[6px] pb-[14px] pt-[10px]">
          {adminArea && (
            <Link href="/dashboard" title="Kembali ke aplikasi" className={cn(lineItem, idle)}>
              <ArrowLeft className="size-[18px] shrink-0" strokeWidth={1.6} />
              <span className={label}>Kembali ke aplikasi</span>
            </Link>
          )}
          {/* Timer fokus selalu di sini (semua halaman belajar), bukan mengambang di atas isi */}
          <button
            hidden={adminArea}
            onClick={toggleFocusTimer}
            title={`Timer fokus · ${timer.time}`}
            aria-expanded={timer.open}
            className={cn(item, timer.open ? "border-transparent bg-raised text-ink" : timer.active ? "border-transparent text-primary hover:bg-raised" : idle)}
          >
            {/* berjalan = cincin progres; diam = stopwatch flat */}
            {timer.active ? <TimerIcon t={timer} className="size-[22px] shrink-0" /> : sm("timer")}
            <span className={cn("min-w-0 flex-1 truncate text-left", label)}>{timer.label}</span>
            <span className={cn("text-[13px] tabular-nums", timer.active ? "font-semibold" : "text-muted", label)}>{timer.time}</span>
          </button>
          {/* Pusat Bantuan = halaman publik /bantuan (bisa juga dibuka tanpa akun) */}
          <Link href="/bantuan" hidden={adminArea} title="Bantuan" className={cn(item, idle)}>
            {sm("help")}
            <span className={label}>Bantuan</span>
          </Link>
          <button onClick={togglePin} title="Sematkan atau ciutkan sidebar" className={cn(item, pinOn, "collapsed:bg-transparent collapsed:text-muted collapsed:hover:bg-raised collapsed:hover:text-ink")}>
            {sm("panel")}
            <span className={label}>
              <span className="collapsed:hidden">Disematkan</span>
              <span className="hidden collapsed:inline">Sematkan</span>
            </span>
          </button>
          <button onClick={toggleTheme} title="Ganti tema" className={cn(item, idle)}>
            <FlatIcon name="sun" className="hidden size-[22px] dark:block" />
            <FlatIcon name="moon" className="size-[22px] dark:hidden" />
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
          className="press pointer-events-auto relative grid size-11 place-items-center rounded-2xl border-2 border-line bg-card text-ink"
        >
          <Menu className="size-5" />
          {/* Tanda timer berjalan (cincin progres); rinciannya di laci, tanpa pil yang menutupi isi */}
          {timer.active && (
            <span className="absolute -right-1.5 -top-1.5 grid size-[22px] place-items-center rounded-full border-2 border-line bg-card">
              <TimerIcon t={timer} className="size-4" />
            </span>
          )}
        </button>
        {/* Di halaman belajar (materi, kuis, flashcard, hasil prediksi) pil streak disembunyikan agar tidak menutupi isi */}
        {!studying && !adminArea && (
          <Link
            href="/streak"
            aria-label={`Streak ${streak} hari`}
            className={cn("press pointer-events-auto flex h-11 items-center gap-1 rounded-full border-2 border-line bg-card pl-2 pr-3.5 text-[15px] font-bold tabular-nums", streakActive ? "text-primary" : "text-muted")}
          >
            {/* api berwarna hanya saat streak menyala hari ini; padam = ikon garis abu */}
            {streakActive ? <FlatIcon name="flame" className="size-6" /> : <Flame className="size-5" strokeWidth={1.8} />} {streak}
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
          "fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[82vw] flex-col rounded-r-[28px] bg-card transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={cn("flex items-center justify-between px-5 pt-5", adminArea ? "pb-6" : "pb-8")}>
          <Logo href={adminArea ? "/admin" : null} className="text-base" />
          <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="press grid size-10 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        {adminArea ? (
          <div className="sidebar-scroll min-h-0 flex-1 px-3 pb-2">
            <AdminNav active={adminActive} counts={adminCounts} onPick={() => setOpen(false)} />
          </div>
        ) : (
          <>
            <div className="sidebar-scroll min-h-0 flex-1 px-3 pb-2">
              <NavList items={items} active={active} onPick={() => setOpen(false)} eager main />
              {mat && (
                <>
                  <p className="mb-2 mt-6 px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Materi</p>
                  <NavList items={notes} active={activeNote} onPick={() => setOpen(false)} />
                </>
              )}
            </div>
          </>
        )}
        <div className="mx-3 h-[2px] shrink-0 rounded-full bg-line" />
        <div className="shrink-0 space-y-1 px-3 py-3">
          {adminArea && (
            <Link href="/dashboard" onClick={() => setOpen(false)} className={cn(lineItem, idle)}>
              <ArrowLeft className="size-[18px] shrink-0" strokeWidth={1.6} /> Kembali ke aplikasi
            </Link>
          )}
          <button hidden={adminArea} onClick={() => { setOpen(false); openFocusTimer(); }} className={cn(item, timer.active ? "border-transparent text-primary hover:bg-raised" : idle)}>
            {timer.active ? <TimerIcon t={timer} className="size-[22px] shrink-0" /> : sm("timer")}
            <span className="min-w-0 flex-1 truncate text-left">{timer.label}</span>
            <span className={cn("text-[13px] tabular-nums", timer.active ? "font-semibold" : "text-muted")}>{timer.time}</span>
          </button>
          <Link href="/bantuan" hidden={adminArea} onClick={() => setOpen(false)} className={cn(item, idle)}>
            {sm("help")} Bantuan
          </Link>
          <button onClick={toggleTheme} className={cn(item, idle)}>
            <FlatIcon name="sun" className="hidden size-[22px] dark:block" />
            <FlatIcon name="moon" className="size-[22px] dark:hidden" />
            <span className="hidden dark:inline">Mode Terang</span>
            <span className="dark:hidden">Mode Gelap</span>
          </button>
        </div>
      </aside>
    </>
  );
}
