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
 * `inverse` = di atas latar oranye (penutup landing page): tulisan putih + kepala versi latar gelap.
 * `href={null}` = hanya tampilan, tidak bisa diklik (sidebar aplikasi).
 */
export function Logo({ href = "/", className, inverse }: { href?: string | null; className?: string; inverse?: boolean }) {
  const cls = cn("inline-flex items-center gap-2", className);
  const body = (
    <>
      <LogoMark className="size-8" variant={inverse ? "dark" : "auto"} />
      <span className={cn("font-display text-[17.5px] font-semibold leading-none tracking-[-0.01em]", inverse ? "text-on-primary" : "text-ink")}>
        mahasiswa.app
      </span>
    </>
  );
  if (href === null) return <span className={cn(cls, "cursor-default select-none")}>{body}</span>;
  return (
    <Link href={href} aria-label="mahasiswa.app" className={cls}>
      {body}
    </Link>
  );
}
