"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { setDisplay, type ThemePref } from "@/lib/display";

/** "system" = ikut tema OS/browser dan berganti otomatis saat tema OS berubah. */
export function setTheme(theme: ThemePref) {
  setDisplay("theme", theme);
}

/** Tombol cepat di sidebar: balik tema yang sedang tampil lalu simpan sebagai pilihan manual. */
export function toggleTheme() {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

/** Tombol ganti tema. Ikon & label mengikuti tema aktif lewat CSS (tanpa state, tanpa kedip). */
export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn("flex items-center justify-center gap-2", className)}
      aria-label="Ganti tema"
      title="Ganti tema terang/gelap"
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
      {withLabel && (
        <>
          <span className="hidden dark:inline">Terang</span>
          <span className="dark:hidden">Gelap</span>
        </>
      )}
    </button>
  );
}
