"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { popupField } from "./ui";

/** Jumlah chip per halaman. Lebih dari ini → chip pager ("9–16 ›" / "‹ 1–8"), tanpa gulir. */
const PAGE = 8;

/**
 * Pilih mata kuliah lewat chip yang bisa diketuk (pola "mood chips" moodboard redesign 2026-12-18), bukan
 * dropdown. Chip terpilih = pil jingga penuh; "+ Mata kuliah baru" bergaris putus mengubah baris menjadi kolom
 * nama. Bila mata kuliah banyak, chip dibagi per halaman (8 sekaligus; mis. 1–8, lalu chip "9–16 ›" untuk
 * pindah, dan "‹ 1–8" untuk kembali), tidak ada gulir di dalam modal. Halaman awal mengikuti chip terpilih.
 * Selama mengetik nama baru, kolom tetap terbuka (tidak berubah jadi chip walau namanya kebetulan sama
 * dengan yang sudah ada, beri tanda halus). Membatalkan nama baru mengembalikan pilihan sebelumnya.
 * `courses === null` = daftar belum dimuat.
 */
export function CourseChips({
  courses,
  value,
  onChange,
  ariaLabel = "Mata kuliah",
}: {
  courses: string[] | null;
  value: string;
  onChange: (v: string) => void;
  ariaLabel?: string;
}) {
  const [adding, setAdding] = useState(false);
  // null = ikuti halaman chip terpilih (awal); angka = pengguna sudah memakai pager
  const [page, setPage] = useState<number | null>(null);
  const prev = useRef("");
  if (!courses) return null;
  const trimmed = value.trim();
  const existing = courses.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  // Daftar kosong atau sedang menambah nama baru → kolom teks; selain itu chip / pager.
  const typing = courses.length === 0 || adding;

  const pages = Math.max(1, Math.ceil(courses.length / PAGE));
  const selectedIdx = courses.findIndex((c) => c.toLowerCase() === trimmed.toLowerCase());
  const current = page ?? (selectedIdx >= 0 ? Math.floor(selectedIdx / PAGE) : 0);
  const safePage = Math.min(current, pages - 1);
  const start = safePage * PAGE;
  const shown = courses.slice(start, start + PAGE);
  const prevStart = Math.max(0, start - PAGE);
  const nextStart = start + PAGE;
  const range = (a: number, b: number) => `${a + 1}–${Math.min(b, courses.length)}`;

  const chip =
    "press inline-flex h-9 max-w-full items-center rounded-full border-2 px-3 text-[13px] font-bold transition-colors pointer-coarse:h-10 sm:h-10 sm:px-4 sm:text-sm";
  const pager = cn(chip, "gap-0.5 border-line bg-transparent px-2.5 text-muted hover:border-primary/50 hover:text-ink sm:px-3");

  return (
    <>
      {!typing && (
        <div role="radiogroup" aria-label={ariaLabel} className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {safePage > 0 && (
            <button
              type="button"
              aria-label={`Halaman sebelumnya, mata kuliah ${range(prevStart, prevStart + PAGE)}`}
              title="Halaman sebelumnya"
              onClick={() => setPage(safePage - 1)}
              className={pager}
            >
              <ChevronLeft className="size-4" strokeWidth={2.4} /> {range(prevStart, prevStart + PAGE)}
            </button>
          )}
          {shown.map((c) => {
            const on = c.toLowerCase() === trimmed.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setAdding(false);
                  onChange(c);
                }}
                className={cn(
                  chip,
                  "truncate",
                  on ? "border-transparent bg-primary text-on-primary" : "border-line bg-paper text-ink hover:border-primary/50",
                )}
              >
                {c}
              </button>
            );
          })}
          {nextStart < courses.length && (
            <button
              type="button"
              aria-label={`Halaman berikutnya, mata kuliah ${range(nextStart, nextStart + PAGE)}`}
              title="Halaman berikutnya"
              onClick={() => setPage(safePage + 1)}
              className={pager}
            >
              {range(nextStart, nextStart + PAGE)} <ChevronRight className="size-4" strokeWidth={2.4} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              prev.current = trimmed;
              setAdding(true);
              onChange("");
            }}
            className={cn(chip, "border-dashed border-line text-muted hover:border-primary/60 hover:text-primary")}
          >
            <Plus className="size-4" strokeWidth={2.4} /> Mata kuliah baru
          </button>
        </div>
      )}

      {typing && (
        <div>
          <div className="relative">
            <input
              autoFocus={courses.length > 0}
              autoComplete="off"
              value={trimmed}
              onChange={(e) => onChange(e.target.value)}
              maxLength={80}
              placeholder={courses.length ? "Nama mata kuliah baru" : "Mis. Fisika Dasar"}
              aria-label="Nama mata kuliah"
              className={cn(popupField, courses.length > 0 && "pr-11")}
            />
            {courses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  // Batal mengetik nama baru: pulihkan chip yang tadi terpilih
                  onChange(courses.some((c) => c.toLowerCase() === prev.current.toLowerCase()) ? prev.current : "");
                }}
                aria-label="Batal, pilih dari daftar"
                title="Pilih dari daftar"
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          {existing && trimmed && existing.toLowerCase() === trimmed.toLowerCase() && (
            <p className="mt-1.5 text-xs text-muted">Sudah ada di daftar, jadi akan memakai &ldquo;{existing}&rdquo;.</p>
          )}
        </div>
      )}
    </>
  );
}
