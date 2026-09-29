"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { setDisplay } from "@/lib/display";

/** Balik tema yang sedang tampil lalu simpan sebagai pilihan manual (tombol di sidebar & halaman publik). */
export function toggleTheme() {
  setDisplay("theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

/** Tombol ganti tema. Ikon mengikuti tema aktif lewat CSS (tanpa state, tanpa kedip). */
export function ThemeToggle({ className }: { className?: string }) {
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
    </button>
  );
}
