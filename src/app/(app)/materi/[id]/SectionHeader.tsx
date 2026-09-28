import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tautan kembali ke materi (dengan judulnya) untuk halaman bagian materi & bab. `href` untuk kembali ke tempat lain. */
export function BackToMaterial({ id, title, href, className }: { id: string; title: string; href?: string; className?: string }) {
  return (
    <Link
      href={href ?? `/materi/${id}`}
      className={cn("no-print inline-flex max-w-full items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink pointer-coarse:min-h-[44px]", className)}
    >
      <ArrowLeft className="size-4 shrink-0" />
      <span className="truncate">{title}</span>
    </Link>
  );
}

/** Kepala halaman bagian materi (Flashcards, Kuis, AI Tutor, …). */
export function SectionHeader({
  id,
  material,
  title,
  description,
  action,
  back,
}: {
  id: string;
  material: string;
  /** Ganti tautan kembali (mis. dari soal kuis ke daftar kuis). */
  back?: { href: string; label: string };
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <>
      <BackToMaterial id={id} title={back?.label ?? material} href={back?.href} className="mb-4" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
          {description && <p className="mt-1.5 text-muted">{description}</p>}
        </div>
        {action}
      </div>
    </>
  );
}
