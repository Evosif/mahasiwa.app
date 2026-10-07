"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Dropdown } from "./Dropdown";
import { cn } from "@/lib/utils";

const NEW = "__new__";

// Ukuran kolom: "md" untuk form biasa, "lg" untuk popup Materi Baru (seperti pelajarin.ai).
const SIZES = {
  md: { box: "h-[42px] rounded-xl border bg-card px-4", text: "text-sm", input: "text-[16px] sm:text-sm" },
  lg: { box: "h-12 rounded-2xl border-2 bg-paper/60 px-4", text: "text-sm", input: "text-[16px] sm:text-sm" },
};

/**
 * Pilih mata kuliah dari daftar, atau ketik nama baru lewat pilihan "+ Mata kuliah baru".
 * `required`: tanpa pilihan "Tanpa mata kuliah"; bila belum punya mata kuliah langsung tampil kolom nama baru.
 */
export function CourseSelect({
  courses, value, onChange, name, required, size = "md",
}: { courses: string[]; value: string; onChange: (v: string) => void; name?: string; required?: boolean; size?: keyof typeof SIZES }) {
  const [picked, setPicked] = useState(false);
  const adding = picked || (!!required && courses.length === 0);
  const list = value && !adding && !courses.includes(value) ? [...courses, value] : courses;

  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      {adding ? (
        <div className="relative">
          <input
            autoFocus={picked}
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            maxLength={80}
            placeholder={courses.length ? "Nama mata kuliah baru" : "Nama mata kuliah, mis. Fisika Dasar"}
            aria-label="Nama mata kuliah baru"
            // Teks 16px di HP supaya iOS tidak zoom
            className={cn(
              SIZES[size].box,
              SIZES[size].input,
              "w-full border-line pr-11 text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15",
            )}
          />
          {courses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setPicked(false);
                onChange("");
              }}
              aria-label="Batal, pilih dari daftar"
              title="Pilih dari daftar"
              className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-raised hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      ) : (
        <Dropdown
          aria-label="Mata kuliah"
          value={value}
          onChange={(v) => {
            if (v !== NEW) return onChange(v);
            setPicked(true);
            onChange("");
          }}
          placeholder={required ? "Pilih mata kuliah…" : undefined}
          chevron={size === "lg" ? "updown" : "down"}
          options={[
            ...(required ? [] : [{ value: "", label: "Tanpa mata kuliah" }]),
            ...list.map((c) => ({ value: c, label: c })),
            { value: NEW, label: "+ Mata kuliah baru" },
          ]}
          className={cn(SIZES[size].box, SIZES[size].text, "border-line")}
        />
      )}
    </>
  );
}
