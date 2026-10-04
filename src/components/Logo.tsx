import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className, variant = "auto" }: { className?: string; variant?: "auto" | "light" | "dark" }) {
  return (
    <span className={cn("relative inline-block size-8 shrink-0", className)} aria-hidden>
      {variant !== "dark" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/logo-mark-light.svg?v=10" alt="" className={cn("size-full", variant === "auto" && "dark:hidden")} />
      )}
      {variant !== "light" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/logo-mark-dark.svg?v=10" alt="" className={cn("size-full", variant === "auto" && "hidden dark:block")} />
      )}
    </span>
  );
}

/**
 * Logo = kepala maskot + tulisan "mahasiswa.app". Tulisannya teks HTML berfont Quicksand (font judul), BUKAN bagian
 * SVG: SVG lewat <img> tidak bisa memakai font web, sehingga dulu jatuh ke Arial Bold yang kaku.
 * Ukuran disetel pemilik di header landing: 17,5px (15,75px "kecil", 20px & 23px "kebesaran").
 */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="mahasiswa.app" className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className="size-8" />
      <span className="font-display text-[17.5px] font-semibold leading-none tracking-[-0.01em] text-ink">
        mahasiswa.app
      </span>
    </Link>
  );
}
