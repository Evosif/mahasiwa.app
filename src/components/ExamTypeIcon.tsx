import { cn } from "@/lib/utils";

/**
 * Ikon garis **UTS** (khusus pilihan Jenis ujian di popup Buat Prediksi): lingkaran yang separuh kanannya terisi —
 * "baru separuh jalan" / tengah semester. Memakai `currentColor`: redup (`text-muted`) saat belum dipilih, biru
 * saat kartunya aktif. (Latihan, Kuis, dan UAS memakai ikon flat di `FlatIcon`.)
 */
export function UtsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("shrink-0", className ?? "size-7")}
    >
      <circle cx="12" cy="12" r="8.3" />
      <path d="M12 3.7a8.3 8.3 0 0 1 0 16.6Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
