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

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} aria-label="mahasiswa.app" className={cn("inline-flex items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-light.svg?v=10" alt="" className="h-8 w-auto dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-dark.svg?v=10" alt="" className="hidden h-8 w-auto dark:block" />
    </Link>
  );
}
