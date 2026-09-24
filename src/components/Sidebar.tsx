"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flame, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { NAV, activeHref } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "./Logo";
import { toggleTheme } from "./ThemeToggle";

type Props = { streak: number };

// Fokus keyboard ditandai latar, bukan garis oranye (garis terpotong tepi sidebar)
const item = "flex h-[40px] w-full items-center gap-3 whitespace-nowrap rounded-xl px-[14px] text-[14px] transition-colors focus-visible:outline-none";
const idle = "text-muted hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink";
const on = "bg-primary-soft text-primary";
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

function NavList({ items, active, onPick, rail }: { items: (typeof NAV)[number][]; active: string | null; onPick?: () => void; rail?: boolean }) {
  return (
    <nav className="space-y-[4px]">
      {items.map((n) => {
        const hit = active === n.href;
        return (
          <Link key={n.href} href={n.href} onClick={onPick} className={cn(item, hit ? on : idle)}>
            <n.icon className={cn("size-[18px] shrink-0", hit && "fill" in n && "fill-current")} strokeWidth={1.6} />
            <span className={cn(rail && label)}>{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar({ streak }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const active = activeHref(pathname);
  const items = [...NAV];
  const [open, setOpen] = useState(false);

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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {/* Desktop — bisa diciutkan jadi ikon saja, melebar lagi saat di-hover */}
      <aside className="group/side fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col overflow-hidden border-r border-line bg-card transition-[width,box-shadow] duration-200 lg:flex collapsed:w-[62px] collapsed:hover:w-[240px] collapsed:hover:shadow-2xl">
        <Link href="/dashboard" className="flex items-center gap-2.5 whitespace-nowrap px-[18px] pb-10 pt-7 text-[17px] font-semibold">
          <LogoMark className="size-7 shrink-0" />
          <span className={label}>
            mahasiswa<span className="text-primary">.app</span>
          </span>
        </Link>
        <p className={cn("mb-2 px-[20px] text-[11px] font-medium uppercase tracking-[0.06em] text-muted", label)}>Menu</p>
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-[8px]">
          <NavList items={items} active={active} rail />
        </div>
        <div className="mx-[8px] h-0.5 shrink-0 rounded-full bg-line" />
        <div className="space-y-[6px] px-[16px] py-4 transition-[padding] duration-200 collapsed:px-[8px] collapsed:group-hover/side:px-[16px]">
          <button onClick={togglePin} className={cn(item, on, "collapsed:bg-transparent collapsed:text-muted collapsed:hover:bg-raised collapsed:hover:text-ink")}>
            <PinIcon />
            <span className={label}>
              <span className="collapsed:hidden">Disematkan</span>
              <span className="hidden collapsed:inline">Sematkan</span>
            </span>
          </button>
          <button onClick={toggleTheme} className={cn(item, idle)}>
            <Sun className="hidden size-[18px] shrink-0 dark:block" strokeWidth={1.6} />
            <Moon className="size-[18px] shrink-0 dark:hidden" strokeWidth={1.6} />
            <span className={label}>
              <span className="hidden dark:inline">Mode Terang</span>
              <span className="dark:hidden">Mode Gelap</span>
            </span>
          </button>
          <button onClick={logout} className={cn(item, "text-muted hover:bg-danger-soft hover:text-danger")}>
            <LogOut className="size-[18px] shrink-0" strokeWidth={1.6} />
            <span className={label}>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile: tombol menu + laci */}
      <header className="pointer-events-none sticky top-0 z-30 flex items-center justify-between px-4 py-3 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          className="pointer-events-auto grid size-11 place-items-center rounded-xl border border-line bg-card text-ink shadow-sm"
        >
          <Menu className="size-5" />
        </button>
        <Link href="/streak" className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1.5 text-sm font-bold text-primary shadow-sm">
          <Flame className="size-4" /> {streak}
        </Link>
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
      >
        <div className="flex items-center justify-between px-5 pb-8 pt-5">
          <Logo href="/dashboard" className="text-base" />
          <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink">
            <X className="size-5" />
          </button>
        </div>
        <p className="mb-2 px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Menu</p>
        <div className="flex-1 overflow-y-auto px-3">
          <NavList items={items} active={active} onPick={() => setOpen(false)} />
        </div>
        <div className="mx-2.5 h-0.5 rounded-full bg-line" />
        <div className="flex items-center justify-around px-3 py-3">
          <button onClick={toggleTheme} aria-label="Ganti tema" className="grid size-11 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
            <Sun className="hidden size-5 dark:block" strokeWidth={1.6} />
            <Moon className="size-5 dark:hidden" strokeWidth={1.6} />
          </button>
          <button onClick={logout} aria-label="Keluar" className="grid size-11 place-items-center rounded-xl text-danger hover:bg-danger-soft">
            <LogOut className="size-5" strokeWidth={1.6} />
          </button>
        </div>
      </aside>
    </>
  );
}
