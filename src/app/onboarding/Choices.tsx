import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Bentuk pilihan jawaban Kenalan (redesign 2026-12-20). Semuanya kartu putih bergaris 2px dengan alas "3D" tipis
 * (`.choice-tile`, sama seperti kartu Jenis ujian); terpilih = garis, alas, dan penanda jadi jingga. Tanpa isian
 * berwarna (garis solid di atas latar redup ditolak pemilik) dan tanpa emoji (peninggalan desain lama).
 */
const TILE = { "--tile-c": "var(--primary)" } as React.CSSProperties;

/** Atribut aksesibilitas: pilihan tunggal = radio, pilihan ganda = tombol tekan. */
const pick = (on: boolean, multi?: boolean) => (multi ? { "aria-pressed": on } : { role: "radio", "aria-checked": on });

/** Penanda di kanan: lingkaran (pilih satu) atau kotak (boleh banyak), jingga bercentang saat terpilih. */
export function Mark({ on, multi }: { on: boolean; multi?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-6 shrink-0 place-items-center border-2 transition-colors",
        multi ? "rounded-lg" : "rounded-full",
        on ? "border-primary bg-primary text-on-primary" : "border-line bg-card",
      )}
    >
      {on && <Check className="size-3.5" strokeWidth={3.5} />}
    </span>
  );
}

/** Baris pilihan (daftar pendek): ikon flat opsional, judul tebal + keterangan, penanda di kanan. */
export function ChoiceRow({
  label, desc, icon, on, multi, onClick,
}: { label: string; desc?: string; icon?: React.ReactNode; on: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...pick(on, multi)}
      data-on={on || undefined}
      style={TILE}
      className="choice-tile flex w-full items-center gap-3.5 rounded-2xl bg-card px-4 py-3 text-left pointer-coarse:min-h-14"
    >
      {icon && <span className="grid size-10 shrink-0 place-items-center">{icon}</span>}
      <span className="min-w-0 flex-1 py-1">
        <span className={cn("block text-[15.5px] font-bold leading-snug transition-colors", on ? "text-primary" : "text-ink")}>{label}</span>
        {desc && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{desc}</span>}
      </span>
      <Mark on={on} multi={multi} />
    </button>
  );
}

/** Pil pilihan (daftar panjang): terpilih = jingga penuh seperti chip mata kuliah, dengan centang bila boleh banyak. */
export function ChoiceChip({ label, on, multi, onClick }: { label: string; on: boolean; multi?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...pick(on, multi)}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-left text-[14.5px] font-semibold leading-tight transition active:translate-y-0.5",
        on
          ? "border-primary bg-primary text-on-primary shadow-[0_3px_0_var(--primary-ink)] active:shadow-[0_1px_0_var(--primary-ink)]"
          : "border-line bg-card text-ink shadow-[0_3px_0_var(--line)] hover:border-primary/50 active:shadow-[0_1px_0_var(--line)]",
      )}
    >
      {on && multi && <Check className="-ml-1 size-4 shrink-0" strokeWidth={3} />}
      {label}
    </button>
  );
}

export function Chips({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2.5">
      {children}
    </div>
  );
}

/** Kotak angka (semester): kategori kecil, angka besar, keterangan. */
export function NumberTile({
  kicker, value, desc, on, onClick,
}: { kicker: string; value: string; desc: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} {...pick(on)} data-on={on || undefined} style={TILE} className="choice-tile relative rounded-2xl bg-card p-4 text-left">
      <span className="absolute right-3.5 top-3.5">
        <Mark on={on} />
      </span>
      <span className="block text-[12px] font-bold uppercase tracking-[0.08em] text-muted">{kicker}</span>
      <span className={cn("tabular mt-1.5 block font-display text-[30px] font-bold leading-none transition-colors", on ? "text-primary" : "text-ink")}>{value}</span>
      <span className="mt-2 block text-[13px] leading-snug text-muted">{desc}</span>
    </button>
  );
}

/** Kartu gaya bahasa: contoh kalimat Maha di gelembung, lalu nama gaya + penanda. */
export function ToneCard({ label, sample, on, onClick }: { label: string; sample: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} {...pick(on)} data-on={on || undefined} style={TILE} className="choice-tile flex flex-col rounded-2xl bg-card p-4 text-left">
      <span className="block rounded-[18px] rounded-tl-[6px] bg-raised px-3.5 py-2.5 text-[15px] leading-snug text-ink">{sample}</span>
      <span className="mt-3.5 flex items-center justify-between gap-3">
        <span className={cn("text-[15.5px] font-bold transition-colors", on ? "text-primary" : "text-ink")}>{label}</span>
        <Mark on={on} />
      </span>
    </button>
  );
}
