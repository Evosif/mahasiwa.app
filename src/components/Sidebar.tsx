"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CircleHelp, Flame, Menu, Moon, Sun, X } from "lucide-react";
import { ADMIN_NAV, MATERIAL_NAV, NAV, activeHref, adminActiveHref, isAdminPath, materialRoute } from "@/lib/nav";
import { useCurrentChapter } from "@/lib/current-chapter";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "./Logo";
import { toggleTheme } from "./ThemeToggle";
import { ChapterFileIcon } from "./NoteIcons";
import { Modal, ModalActions } from "./Modal";
import { Button } from "./ui";
import { TimerIcon, openFocusTimer, toggleFocusTimer, useFocusTimer } from "./FocusTimer";

type Props = { streak: number; streakActive: boolean; admin?: boolean; adminCounts?: Record<string, number> };

// Halaman belajar: pil streak di HP disembunyikan supaya fokus ke isi
const STUDY_PAGES = ["/materi", "/kuis", "/flashcard"];

// Fokus keyboard ditandai latar, bukan garis oranye (garis terpotong tepi sidebar)
const item = "flex h-[40px] w-full items-center gap-3 whitespace-nowrap rounded-[16px] px-[12px] text-[14px] transition-colors focus-visible:outline-none pointer-coarse:min-h-[44px]";
const idle = "text-muted hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink";
const on = "bg-primary-soft font-medium text-primary";
// Teks yang disembunyikan saat sidebar diciutkan (muncul lagi saat di-hover)
const label = "transition-opacity duration-200 collapsed:opacity-0 collapsed:group-hover/side:opacity-100";

/** Ikon panel: bagian kiri terisi saat disematkan, garis saja saat diciutkan. */
function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" className="size-[18px] shrink-0" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9 4v16" />
      <path d="M6 4h3v16H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" fill="currentColor" className="collapsed:hidden" />
    </svg>
  );
}

/** Sematkan / ciutkan sidebar desktop; disimpan di localStorage. */
function togglePin() {
  const el = document.documentElement;
  const next = el.dataset.sidebar === "collapsed" ? "pinned" : "collapsed";
  el.dataset.sidebar = next;
  try {
    localStorage.setItem("sidebar", next);
  } catch {}
}

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; fill?: boolean; badge?: number };

function NavList({ items, active, onPick, rail, eager }: { items: readonly NavItem[]; active: string | null; onPick?: () => void; rail?: boolean; eager?: boolean }) {
  return (
    <nav className="space-y-[4px]">
      {items.map((n) => {
        const hit = active === n.href;
        return (
          <Link key={n.href} href={n.href} prefetch={eager ? true : undefined} onClick={onPick} title={n.label} aria-current={hit ? "page" : undefined} className={cn(item, hit ? on : idle)}>
            <n.icon className={cn("size-[18px] shrink-0", hit && n.fill && "fill-current")} strokeWidth={1.6} />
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
  const items: NavItem[] = [...NAV];
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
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
      <aside className="app-sidebar group/side fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col overflow-hidden border-r border-line bg-paper transition-[width,box-shadow] duration-200 lg:flex collapsed:w-[62px] collapsed:hover:w-[240px] collapsed:hover:shadow-2xl">
        <Link href={adminArea ? "/admin" : "/dashboard"} className={cn("flex shrink-0 items-center gap-[14px] whitespace-nowrap px-[18px] pt-4 font-display text-[17px] font-bold text-ink", adminArea ? "pb-8" : "pb-10")}>
          <LogoMark className="size-7 shrink-0" />
          <span className={label}>
            mahasiswa.app
          </span>
        </Link>
        {adminArea ? (
          <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden px-[6px] pb-2">
            <AdminNav active={adminActive} counts={adminCounts} rail />
          </div>
        ) : (
          <>
            <p className={cn("mb-2 px-[18px] text-[10px] font-medium uppercase tracking-[0.08em] text-muted", label)}>Menu</p>
            <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden px-[6px] pb-2">
              <NavList items={items} active={active} rail eager />
              {mat && (
                <>
                  <p className={cn("mb-2 mt-6 px-[12px] text-[10px] font-medium uppercase tracking-[0.08em] text-muted", label)}>Materi</p>
                  <NavList items={notes} active={activeNote} rail />
                </>
              )}
            </div>
          </>
        )}
        <div className="mx-[6px] h-px shrink-0 bg-line" />
        <div className="sidebar-actions shrink-0 space-y-[6px] px-[14px] pb-[16px] pt-[12px] transition-[padding] duration-200 collapsed:px-[6px] collapsed:group-hover/side:px-[14px]">
          {adminArea && (
            <Link href="/dashboard" title="Kembali ke aplikasi" className={cn(item, idle)}>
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
            className={cn(item, timer.open ? "bg-raised text-ink" : timer.active ? "text-primary hover:bg-raised" : idle)}
          >
            <TimerIcon t={timer} className="size-[18px] shrink-0" />
            <span className={cn("min-w-0 flex-1 truncate text-left", label)}>{timer.label}</span>
            <span className={cn("text-[13px] tabular-nums", timer.active ? "font-semibold" : "text-muted", label)}>{timer.time}</span>
          </button>
          <button hidden={adminArea} onClick={() => setHelp(true)} title="Bantuan" className={cn(item, idle)}>
            <CircleHelp className="size-[18px] shrink-0" strokeWidth={1.6} />
            <span className={label}>Bantuan</span>
          </button>
          <button onClick={togglePin} title="Sematkan atau ciutkan sidebar" className={cn(item, on, "collapsed:bg-transparent collapsed:text-muted collapsed:hover:bg-raised collapsed:hover:text-ink")}>
            <PinIcon />
            <span className={label}>
              <span className="collapsed:hidden">Disematkan</span>
              <span className="hidden collapsed:inline">Sematkan</span>
            </span>
          </button>
          <button onClick={toggleTheme} title="Ganti tema" className={cn(item, idle)}>
            <Sun className="hidden size-[18px] shrink-0 dark:block" strokeWidth={1.6} />
            <Moon className="size-[18px] shrink-0 dark:hidden" strokeWidth={1.6} style={{ transform: "scaleX(-1)" }} />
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
            <Flame className="size-4" /> {streak}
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
          "fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[82vw] flex-col bg-paper shadow-2xl transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-hidden={!open}
        inert={!open}
      >
        <div className={cn("flex items-center justify-between px-5 pt-5", adminArea ? "pb-6" : "pb-8")}>
          <Logo href={adminArea ? "/admin" : "/dashboard"} className="text-base" />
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
          <button hidden={adminArea} onClick={() => { setOpen(false); setHelp(true); }} className={cn(item, idle)}>
            <CircleHelp className="size-[18px] shrink-0" strokeWidth={1.6} /> Bantuan
          </button>
          <button onClick={toggleTheme} className={cn(item, idle)}>
            <Sun className="hidden size-[18px] shrink-0 dark:block" strokeWidth={1.6} />
            <Moon className="size-[18px] shrink-0 dark:hidden" strokeWidth={1.6} />
            <span className="hidden dark:inline">Mode Terang</span>
            <span className="dark:hidden">Mode Gelap</span>
          </button>
        </div>
      </aside>
      {help && (
        <Modal title="Bantuan belajar" description="Mulai dari materi kuliahmu, lalu cek apa yang sudah kamu pahami." onClose={() => setHelp(false)}>
          <ol className="mt-5 space-y-4">
            {[
              ["Unggah materi", "Tambahkan dokumen, foto, atau teks melalui Materi Baru di Dashboard. Pilih mata kuliahnya, lalu baca catatan per bab."],
              ["Coba mengingat tanpa melihat", "Gunakan flashcards dan kuis dari menu Materi. Baca kembali bagian yang belum kamu kuasai."],
              ["Tanyakan bagian yang belum jelas", "Buka Chat AI di kanan bawah halaman bab. Minta penjelasan atau contoh, lalu cocokkan dengan dokumen sumber."],
            ].map(([title, description], index) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{index + 1}</span>
                <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-sm leading-relaxed text-muted">{description}</p></div>
              </li>
            ))}
          </ol>
          <Link href="/profil" onClick={() => setHelp(false)} className="mt-5 inline-block text-sm font-medium text-primary hover:underline">Atur ukuran teks dan preferensi belajar di Profil</Link>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Link href="/privasi" onClick={() => setHelp(false)} className="hover:text-ink hover:underline">Kebijakan Privasi</Link>
            <Link href="/ketentuan" onClick={() => setHelp(false)} className="hover:text-ink hover:underline">Ketentuan Layanan</Link>
          </p>
          <ModalActions onCancel={() => setHelp(false)} cancelLabel="Tutup">
            <Button size="lg" onClick={() => setHelp(false)}>Mengerti</Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
