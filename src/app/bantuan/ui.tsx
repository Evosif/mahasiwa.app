import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Baris artikel tanpa kartu: judul + ringkasan, dipisah garis tipis (dipakai di dalam <ArticleList>).
 * Hover: judul jadi oranye dan panah bergeser. `label` = nama kategori (hasil pencarian).
 * `href` opsional untuk tautan silang ke /belajar/... (default tetap artikel bantuan).
 * Tanpa impor dari @/lib/help: file ini juga dipakai komponen klien, jadi isi artikel tidak ikut terkirim ke browser.
 */
export function ArticleRow({ slug, title, desc, label, href }: { slug: string; title: React.ReactNode; desc: React.ReactNode; label?: string; href?: string }) {
  return (
    <li>
      <Link href={href ?? `/bantuan/${slug}`} className="group flex items-start gap-4 py-4 sm:py-[18px]">
        <span className="min-w-0 flex-1">
          {label && <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</span>}
          <span className="block font-semibold leading-snug transition-colors group-hover:text-primary sm:text-base">{title}</span>
          <span className="mt-1 block text-sm leading-relaxed text-muted">{desc}</span>
        </span>
        <ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
      </Link>
    </li>
  );
}

export function ArticleList({ children, stagger }: { children: React.ReactNode; stagger?: boolean }) {
  return (
    <ul data-reveal={stagger ? "stagger" : undefined} className="divide-y divide-line border-y border-line">
      {children}
    </ul>
  );
}
