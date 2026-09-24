import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path d="M8 12.5 16 8.5l8 4-8 4-8-4Z" fill="#fff" />
      <path d="M11 14.5v4.2c0 1.5 2.3 3 5 3s5-1.5 5-3v-4.2l-5 2.5-5-2.5Z" fill="#fff" fillOpacity=".85" />
      <path d="M24 12.5v5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 text-lg font-bold tracking-tight", className)}>
      <LogoMark />
      <span>
        mahasiswa<span className="text-primary">.app</span>
      </span>
    </Link>
  );
}
