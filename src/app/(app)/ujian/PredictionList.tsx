"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, ChevronRight, Loader2, Plus, Search, X } from "lucide-react";
import { FlatIcon } from "@/components/FlatIcon";
import { LineInput } from "@/components/LineInput";
import { cn, groupBy, timeAgo } from "@/lib/utils";
import type { PredictionCard } from "@/lib/cards";
import { NewPredictionButton } from "./NewPrediction";

const newPredictionClass =
  "btn-3d inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-on-primary transition hover:brightness-105 sm:px-6";

/** Kolom cari + daftar koleksi prediksi (atau kotak kosong berisi ajakan membuat prediksi pertama). */
export function PredictionList({ items, variant = 1 }: { items: PredictionCard[]; variant?: 1 | 2 }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? items.filter((p) => [p.title, p.subject, ...p.topics].some((t) => t.toLowerCase().includes(term))) : items;
  }, [items, q]);

  return (
    <>
      <div className="fade-up relative mb-6" style={{ animationDelay: "40ms" }}>
        <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <LineInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
          placeholder="Cari koleksi…"
          aria-label="Cari koleksi prediksi"
          className={cn("h-11 leading-11 w-full rounded-full border border-line bg-card pl-12 text-[16px] sm:text-sm outline-none transition focus:border-primary", q ? "pr-12" : "pr-5")}
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <X className="size-[18px]" />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        // tanpa maskot: Maha sudah ada di pita kepala (satu maskot per layar)
        <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-12 text-center" style={{ animationDelay: "80ms" }}>
          <FlatIcon name="exam" className="size-14" />
          <h2 className="mt-3 text-lg font-bold">Belum ada prediksi ujian</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">Foto atau file soal ujian tahun lalu sudah cukup untuk mulai.</p>
          <NewPredictionButton className={cn(newPredictionClass, "mt-5")}>
            <Plus className="size-5" strokeWidth={2.5} /> Buat Prediksi Pertama
          </NewPredictionButton>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada koleksi yang cocok.</p>
      ) : (
        <>
          {/* HP: baris ringkas dalam satu kartu (12 kartu tinggi terasa panjang digulir); sm+: grid kartu */}
          {variant === 2 ? (
            // varian 2: dikelompokkan per mata kuliah, label kecil di atas tiap kelompok
            <div className="fade-up space-y-6 sm:hidden">
              {groupBy(shown, (p) => p.subject || "Tanpa mata kuliah").map(([subject, group]) => (
                <section key={subject}>
                  <h2 className="mb-2 flex items-baseline justify-between px-1 text-[12.5px] font-bold uppercase tracking-[0.08em] text-muted">
                    <span className="truncate">{subject}</span>
                    <span className="tabular shrink-0 font-semibold normal-case tracking-normal">{group.length}</span>
                  </h2>
                  <div className="overflow-hidden rounded-3xl border-2 border-line bg-card divide-y-2 divide-line">
                    {group.map((p) => (
                      <PredictionRow key={p.id} p={p} hideSubject />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="fade-up overflow-hidden rounded-3xl border-2 border-line bg-card divide-y-2 divide-line sm:hidden">
              {shown.map((p) => (
                <PredictionRow key={p.id} p={p} />
              ))}
            </div>
          )}
          <div className="stagger hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => (
              <PredictionTile key={p.id} p={p} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

/** Baris ringkas satu koleksi prediksi (HP): ikon, judul satu baris, info singkat, panah. */
export function PredictionRow({ p, hideSubject = false }: { p: PredictionCard; hideSubject?: boolean }) {
  const ready = p.status === "ready";
  return (
    <Link href={`/ujian/${p.id}`} className="flex min-h-[64px] items-center gap-3 px-4 py-2.5 transition-colors active:bg-raised">
      {p.status === "processing" ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
          <Loader2 className="size-5 animate-spin" />
        </span>
      ) : p.status === "error" ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-danger-soft text-danger">
          <AlertCircle className="size-5" />
        </span>
      ) : (
        <FlatIcon name="exam" className="size-10" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold text-ink">{p.title}</span>
        <span className="block truncate text-[13px] text-muted">
          {p.status === "processing"
            ? "Sedang dianalisis…"
            : p.status === "error"
              ? "Gagal diproses, buka untuk mencoba lagi"
              : [hideSubject ? "" : p.subject || "Tanpa mata kuliah", ready ? `${p.questions} soal` : "", timeAgo(p.createdAt)].filter(Boolean).join(" · ")}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted" />
    </Link>
  );
}

/** Kartu satu koleksi prediksi (dipakai halaman Ujian & mata kuliah). */
export function PredictionTile({ p }: { p: PredictionCard }) {
  const ready = p.status === "ready";
  return (
    <Link href={`/ujian/${p.id}`} className="lift group flex min-w-0 flex-col rounded-3xl border-2 border-line bg-card p-5">
      <div className="flex items-center gap-3">
        {p.status === "processing" ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Loader2 className="size-5 animate-spin" />
          </span>
        ) : p.status === "error" ? (
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-danger-soft text-danger">
            <AlertCircle className="size-5" />
          </span>
        ) : (
          <FlatIcon name="exam" className="icon-hop size-11" />
        )}
        <div className="min-w-0 leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Prediksi</p>
          <p className="truncate text-xs font-medium text-muted">{p.subject || "Tanpa mata kuliah"}</p>
        </div>
      </div>
      <h3 className="mt-4 line-clamp-2 text-lg font-bold leading-snug [overflow-wrap:anywhere] group-hover:text-primary">{p.title}</h3>
      {ready && p.topics.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {p.topics.slice(0, 3).map((t) => (
            <span key={t} className="max-w-full truncate rounded-full bg-raised px-2.5 py-0.5 text-[11.5px] font-semibold text-muted">
              {t}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
          {p.status === "processing"
            ? "AI sedang menganalisis pola soal…"
            : p.status === "error"
              ? "Gagal diproses. Buka untuk mencoba lagi."
              : "Prediksi soal dan kunci jawaban siap dipelajari."}
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-xs text-muted">
        <span>{timeAgo(p.createdAt)}</span>
        <span className="tabular">
          {ready ? `${p.questions} soal` : ""}
          {ready && p.files > 0 ? " · " : ""}
          {p.files > 0 ? `${p.files} file` : ""}
        </span>
      </div>
    </Link>
  );
}
