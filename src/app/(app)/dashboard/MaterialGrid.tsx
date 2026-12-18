"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Loader2, Plus, Search, X } from "lucide-react";
import { FlatIcon } from "@/components/FlatIcon";
import { FormatBadge } from "@/components/landing/Art";
import { LineInput } from "@/components/LineInput";
import { Dropdown } from "@/components/Dropdown";
import { NewMaterialButton } from "@/components/NewMaterial";
import { SampleMaterialButton } from "@/components/SampleMaterialButton";
import { cn, timeAgo } from "@/lib/utils";
import type { MaterialCard } from "@/lib/cards";

const PAGE = 9;

export function MaterialGrid({ items }: { items: MaterialCard[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("");
  const [sort, setSort] = useState<"new" | "old" | "az">("new");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);

  const subjects = useMemo(() => [...new Set(items.map((i) => i.subject).filter(Boolean))].sort(), [items]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = items.filter((i) => (!subject || i.subject === subject) && (!s || i.title.toLowerCase().includes(s) || i.snippet.toLowerCase().includes(s)));
    if (sort === "old") r.reverse();
    if (sort === "az") r.sort((a, b) => a.title.localeCompare(b.title));
    return r;
  }, [items, q, subject, sort]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages);
  const shown = list.slice((current - 1) * PAGE, current * PAGE);
  const control = "h-11 rounded-full border border-line bg-card px-5 text-[16px] sm:text-sm outline-none transition focus:border-primary";

  if (items.length === 0)
    return (
      // Tanpa maskot: Maha v7 sudah ada di pita atas Dashboard (satu maskot per layar)
      <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-10 text-center sm:py-12">
        <FlatIcon name="book" className="size-14" />
        <p className="mt-3 text-lg font-bold">Belum ada materi</p>
        <p className="mt-1 text-sm text-muted">PDF, slide, foto catatan, atau video YouTube.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <NewMaterialButton className="btn-3d inline-flex h-11 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-on-primary hover:brightness-105">
            <Plus className="size-4" strokeWidth={2.5} /> Upload materi
          </NewMaterialButton>
          <SampleMaterialButton className="press h-11 rounded-2xl border-2 border-line bg-card px-5 text-sm text-ink hover:bg-raised" />
        </div>
      </div>
    );

  return (
    <div>
      <div className="fade-up mb-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap" style={{ animationDelay: "200ms" }}>
        <div className="relative col-span-2 min-w-0 sm:min-w-60 sm:flex-1">
          <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <LineInput
            aria-label="Cari judul materi"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            onKeyDown={(e) => {
              // Enter = cari di isi semua catatan (bukan hanya judul)
              if (e.key === "Enter" && q.trim().length >= 2) router.push(`/cari?q=${encodeURIComponent(q.trim())}`);
            }}
            enterKeyHint="search"
            placeholder="Cari materi atau konsep…"
            className={cn(control, "w-full leading-11 pl-12", q && "pr-12")}
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setPage(1);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <X className="size-[18px]" />
            </button>
          )}
        </div>
        <Dropdown
          aria-label="Filter mata kuliah"
          value={subject}
          onChange={(v) => {
            setSubject(v);
            setPage(1);
          }}
          options={[{ value: "", label: "Semua Matkul" }, ...subjects.map((s) => ({ value: s, label: s }))]}
          className={cn(control, "sm:min-w-48")}
        />
        <Dropdown
          aria-label="Urutkan"
          value={sort}
          onChange={setSort}
          options={[
            { value: "new", label: "Terbaru" },
            { value: "old", label: "Terlama" },
            { value: "az", label: "A–Z" },
          ]}
          className={cn(control, "sm:min-w-40")}
        />
        <div className="hidden h-11 items-center gap-1 rounded-full border border-line bg-card p-1 sm:flex">
          {(["grid", "list"] as const).map((v) => {
            const Icon = v === "grid" ? LayoutGrid : List;
            return (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-label={v === "grid" ? "Tampilan kotak" : "Tampilan daftar"}
                className={cn("grid size-9 place-items-center rounded-full transition", view === v ? "bg-primary text-on-primary" : "text-muted hover:text-ink")}
              >
                <Icon className="size-[18px]" />
              </button>
            );
          })}
        </div>
      </div>

      {q.trim().length >= 2 && (
        <Link
          href={`/cari?q=${encodeURIComponent(q.trim())}`}
          className="-mt-2 mb-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <Search className="size-4" /> Cari “{q.trim()}” di isi semua catatan →
        </Link>
      )}

      {shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada materi yang cocok.</p>
      ) : (
        <div className={cn("stagger", view === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "space-y-3")}>
          {shown.map((m) => (
            <MaterialTile key={m.id} m={m} view={view} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={cn(
                  "grid size-11 pointer-coarse:size-[44px] place-items-center rounded-full border font-semibold transition",
                  n === current ? "btn-3d border-transparent bg-primary text-on-primary" : "border-line bg-card text-muted hover:text-ink",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">
            Menampilkan {(current - 1) * PAGE + 1}–{Math.min(current * PAGE, list.length)} dari {list.length} materi
          </p>
        </div>
      )}
    </div>
  );
}

/** Kartu satu materi (dipakai Dashboard & halaman mata kuliah). */
export function MaterialTile({ m, view = "grid" }: { m: MaterialCard; view?: "grid" | "list" }) {
  return (
    <Link
      href={`/materi/${m.id}`}
      className={cn("lift group flex min-w-0 rounded-3xl border-2 border-line bg-card p-5", view === "grid" ? "flex-col" : "items-center gap-4")}
    >
      <div className="flex items-center gap-3">
        {m.status === "processing" ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Loader2 className="size-5 animate-spin" />
          </span>
        ) : (
          <FormatBadge kind={m.format} className="icon-hop size-11" />
        )}
        {view === "grid" && (
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{m.type}</p>
            <p className="truncate text-xs font-medium text-muted">{m.subject || "Tanpa mata kuliah"}</p>
          </div>
        )}
      </div>
      <div className={cn("min-w-0", view === "grid" ? "mt-4 flex flex-1 flex-col" : "flex-1")}>
        <h3 className="line-clamp-2 text-lg font-bold leading-snug [overflow-wrap:anywhere] group-hover:text-primary">{m.title}</h3>
        {view === "grid" && (
          <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">
            {m.status === "processing" ? "AI sedang membuat ringkasan…" : m.status === "error" ? "Gagal diproses — buka untuk mencoba lagi." : m.snippet}
          </p>
        )}
        <div className={cn("flex items-center justify-between text-xs text-muted", view === "grid" ? "mt-4" : "mt-1")}>
          <span>{timeAgo(m.createdAt)}</span>
          {m.chapters > 0 && <span>{m.chapters} bab</span>}
        </div>
      </div>
    </Link>
  );
}
