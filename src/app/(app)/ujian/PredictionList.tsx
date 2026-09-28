"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, Loader2, Plus, Search, Target, X } from "lucide-react";
import { Mascot } from "@/components/Mascot";
import { cn, timeAgo } from "@/lib/utils";
import { NewPredictionButton, type MaterialOption } from "./NewPrediction";

export type PredictionCard = {
  id: string;
  title: string;
  subject: string;
  status: string;
  questions: number;
  files: number;
  topics: string[];
  createdAt: string;
};

const newPredictionClass =
  "btn-3d inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6";

/** Kolom cari + daftar koleksi prediksi (atau kotak kosong berisi ajakan membuat prediksi pertama). */
export function PredictionList({ items, materials }: { items: PredictionCard[]; materials: MaterialOption[] }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? items.filter((p) => [p.title, p.subject, ...p.topics].some((t) => t.toLowerCase().includes(term))) : items;
  }, [items, q]);

  return (
    <>
      <div className="fade-up relative mb-6" style={{ animationDelay: "40ms" }}>
        <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari koleksi…"
          aria-label="Cari koleksi prediksi"
          className={cn("h-11 w-full rounded-full border border-line bg-card pl-12 text-[16px] sm:text-sm outline-none transition focus:border-primary", q ? "pr-12" : "pr-5")}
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
        <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-14 text-center" style={{ animationDelay: "80ms" }}>
          <Mascot pose="present" />
          <h2 className="mt-3 text-lg font-bold">Belum ada prediksi ujian</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted">
            Unggah soal ujian lama, lalu AI akan memprediksi soal yang mungkin keluar lengkap dengan kunci jawabannya.
          </p>
          <NewPredictionButton materials={materials} className={cn(newPredictionClass, "mt-6")}>
            <Plus className="size-5" /> Buat Prediksi Pertama
          </NewPredictionButton>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada koleksi yang cocok.</p>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <PredictionTile key={p.id} p={p} />
          ))}
        </div>
      )}
    </>
  );
}

/** Kartu satu koleksi prediksi (dipakai halaman Ujian & mata kuliah). */
export function PredictionTile({ p }: { p: PredictionCard }) {
  return (
    <Link href={`/ujian/${p.id}`} className="lift group flex min-w-0 flex-col rounded-3xl border-2 border-line bg-card p-5">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "icon-hop grid size-11 shrink-0 place-items-center rounded-full",
            p.status === "error" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary",
          )}
        >
          {p.status === "processing" ? <Loader2 className="size-5 animate-spin" /> : p.status === "error" ? <AlertCircle className="size-5" /> : <Target className="size-5" />}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Prediksi</p>
          <p className="truncate text-xs font-medium text-muted">{p.subject || "Tanpa mata kuliah"}</p>
        </div>
      </div>
      <h3 className="mt-4 line-clamp-2 text-lg font-bold leading-snug [overflow-wrap:anywhere] group-hover:text-primary">{p.title}</h3>
      <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">
        {p.status === "processing"
          ? "AI sedang menganalisis pola soal…"
          : p.status === "error"
            ? "Gagal diproses. Buka untuk mencoba lagi."
            : p.topics.length
              ? "Topik: " + p.topics.join(", ")
              : "Prediksi soal dan kunci jawaban siap dipelajari."}
      </p>
      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>{timeAgo(p.createdAt)}</span>
        <span>
          {p.status === "ready" ? `${p.questions} soal` : ""}
          {p.status === "ready" && p.files > 0 ? " · " : ""}
          {p.files > 0 ? `${p.files} file` : ""}
        </span>
      </div>
    </Link>
  );
}
