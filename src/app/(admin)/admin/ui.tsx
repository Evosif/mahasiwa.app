import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { RANGES, type Range } from "@/lib/admin-stats";
import { cn, formatNumber } from "@/lib/utils";

export const box = "rounded-3xl border-2 border-line bg-card p-4 sm:p-5";

/** Kepala tiap halaman admin: judul + satu kalimat, kontrol (rentang waktu, ekspor) di kanan. */
export function AdminHeader({ title, desc, children }: { title: string; desc?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="fade-up mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 max-w-2xl">
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {desc && <p className="mt-1.5 text-sm text-muted sm:text-[15px]">{desc}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const seg = "flex shrink-0 gap-1 rounded-full border-2 border-line bg-card p-1 dark:bg-raised";
const segItem = "whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors pointer-coarse:py-2.5";
const segOn = "bg-raised text-ink dark:bg-paper";
const segOff = "text-muted hover:text-ink";

/** Pilihan bersegmen berupa tautan (rentang waktu, filter, sub-halaman). */
export function Segmented({ label, items, current }: { label: string; items: { key: string; label: React.ReactNode; href: string }[]; current: string }) {
  return (
    <nav aria-label={label} className={cn(seg, "max-w-full overflow-x-auto")}>
      {items.map((it) => (
        <Link key={it.key} href={it.href} scroll={false} aria-current={current === it.key ? "page" : undefined} className={cn(segItem, current === it.key ? segOn : segOff)}>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}

/** Rentang waktu 7/30/90 hari; `href` membangun alamat halaman dengan rentang tsb. */
export function RangePicker({ range, href }: { range: Range; href: (r: Range) => string }) {
  return <Segmented label="Rentang waktu" current={String(range)} items={RANGES.map((r) => ({ key: String(r), label: `${r} hari`, href: href(r) }))} />;
}

/** `?rentang=` untuk halaman sederhana yang hanya punya rentang waktu. */
export const withRange = (path: string) => (r: Range) => (r === 30 ? path : `${path}?rentang=${r}`);

export function Section({ id, title, desc, action, className, children }: { id: string; title: string; desc?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn(box, "min-w-0 scroll-mt-6", className)} aria-labelledby={`${id}-t`}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id={`${id}-t`} className="text-base font-bold sm:text-[17px]">{title}</h2>
          {desc && <p className="mt-0.5 text-[13px] text-muted">{desc}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Garis tren kecil untuk ubin angka (tanpa sumbu; angka lengkapnya ada di halaman grafik). */
export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const y = (v: number) => 28 - (v / max) * 26;
  const last = values.at(-1)!;
  return (
    <div className="relative mt-3 h-7" aria-hidden>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="size-full overflow-visible text-muted/50">
        <polyline
          points={values.map((v, i) => `${(i / (values.length - 1)) * 100},${y(v)}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* Titik akhir = hari ini (warna aksen), di luar SVG supaya tetap bulat */}
      <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-card" style={{ left: "100%", top: `${(y(last) / 30) * 100}%` }} />
    </div>
  );
}

/**
 * Ubin angka utama. `delta` = perubahan % dibanding periode sebelumnya yang sama panjang (panah + teks, tidak hanya warna).
 * `goodUp` = naik itu baik (hijau) atau buruk (merah, mis. materi gagal). `trend` = garis kecil per hari.
 */
export function Kpi({ label, value, sub, delta, goodUp = true, href, trend }: { label: string; value: React.ReactNode; sub?: React.ReactNode; delta?: number; goodUp?: boolean; href?: string; trend?: number[] }) {
  const up = delta !== undefined && delta > 0;
  const down = delta !== undefined && delta < 0;
  const good = (up && goodUp) || (down && !goodUp);
  const body = (
    <>
      <p className="truncate text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold leading-tight">{typeof value === "number" ? formatNumber(value) : value}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
        {delta !== undefined && (
          <span className={cn("inline-flex items-center font-semibold", delta === 0 ? "text-muted" : good ? "text-success" : "text-danger")}>
            {up && <ArrowUpRight className="size-3.5" aria-hidden />}
            {down && <ArrowDownRight className="size-3.5" aria-hidden />}
            {delta === 0 ? "tetap" : `${up ? "naik" : "turun"} ${Math.abs(delta)}%`}
          </span>
        )}
        {sub && <span className="min-w-0">{sub}</span>}
      </p>
      {trend && <Sparkline values={trend} />}
    </>
  );
  return href ? (
    <Link href={href} className={cn(box, "lift-quiet block min-w-0")}>{body}</Link>
  ) : (
    <div className={cn(box, "min-w-0")}>{body}</div>
  );
}

export const KpiRow = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;

/**
 * Daftar batang horizontal (besaran, satu warna). Nilainya tertulis di tiap baris, jadi tidak perlu hover.
 * `share` = tampilkan persen dari total (atau dari `of`).
 */
export function HBars({ rows, share, of, empty = "Belum ada data." }: { rows: { label: React.ReactNode; value: number; key?: string; note?: string }[]; share?: boolean; of?: number; empty?: string }) {
  if (!rows.length || rows.every((r) => !r.value)) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = of ?? rows.reduce((sum, r) => sum + r.value, 0);
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.key ?? (typeof r.label === "string" ? r.label : i)}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              {formatNumber(r.value)}
              {share && <span className="ml-1.5 text-xs font-normal text-muted">{total ? Math.round((r.value / total) * 100) : 0}%</span>}
              {r.note && <span className="ml-1.5 text-xs font-normal text-muted">{r.note}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-[4px] bg-raised">
            <div className="h-full rounded-[4px] bg-primary" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value > 0 ? 3 : 0 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Tabel sederhana yang bisa digeser di HP. */
export function Table({ head, children, minWidth = 560 }: { head: React.ReactNode[]; children: React.ReactNode; minWidth?: number }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead className="text-[11px] uppercase tracking-[0.06em] text-muted">
          <tr className="border-b-2 border-line">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap py-2 pr-4 font-semibold last:pr-0">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-0 [&_td]:py-2.5 [&_td]:pr-4 [&_td:last-child]:pr-0">{children}</tbody>
      </table>
    </div>
  );
}

/** Label kecil berwarna untuk status (selalu dengan teks). */
export function Pill({ tone, children }: { tone: "success" | "danger" | "info" | "sun" | "muted"; children: React.ReactNode }) {
  const tones = {
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
    sun: "bg-sun-soft text-sun",
    muted: "bg-raised text-muted",
  };
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[tone])}>{children}</span>;
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-2xl bg-raised/50 px-4 py-6 text-center text-sm text-muted">{children}</p>;

/** Tombol halaman ‹ n dari N ›. */
export function Pager({ page, pages, href, label = "Halaman" }: { page: number; pages: number; href: (p: number) => string; label?: string }) {
  if (pages <= 1) return null;
  const btn = "grid size-10 place-items-center rounded-full border-2 border-line bg-card transition-colors hover:border-primary/50 pointer-coarse:size-[44px]";
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-center gap-3">
      <Link href={href(page - 1)} aria-label="Halaman sebelumnya" aria-disabled={page === 1} className={cn(btn, page === 1 && "pointer-events-none opacity-40")}>
        <ChevronLeft className="size-4" />
      </Link>
      <span className="text-sm tabular-nums text-muted">
        Halaman <b className="text-ink">{page}</b> dari {pages}
      </span>
      <Link href={href(page + 1)} aria-label="Halaman berikutnya" aria-disabled={page === pages} className={cn(btn, page === pages && "pointer-events-none opacity-40")}>
        <ChevronRight className="size-4" />
      </Link>
    </nav>
  );
}
