import { cn } from "@/lib/utils";

export type ExamTypeIconName = "latihan" | "kuis" | "uts" | "uas";

/**
 * Ikon garis khusus pilihan **Jenis ujian** (popup Buat Prediksi). Sengaja tidak meminjam ikon halaman lain supaya
 * maknanya tidak kabur. Memakai `currentColor`: redup (`text-muted`) saat belum dipilih, berubah warna mengikuti
 * jenis ujian saat kartunya aktif.
 * - latihan: barbel (latihan soal)
 * - kuis: gelembung tanya (cek cepat)
 * - uts: lingkaran separuh terisi (baru separuh jalan / tengah semester)
 * - uas: bendera bertanda centang (garis akhir / akhir semester)
 */
export function ExamTypeIcon({ name, className }: { name: ExamTypeIconName; className?: string }) {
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
      {name === "latihan" && (
        <>
          <path d="M6.5 8.5v7M4.5 10v4M17.5 8.5v7M19.5 10v4" />
          <path d="M6.5 12h11" />
        </>
      )}
      {name === "kuis" && (
        <>
          <path d="M4.5 7A2.5 2.5 0 0 1 7 4.5h10A2.5 2.5 0 0 1 19.5 7v6.5A2.5 2.5 0 0 1 17 16h-4.6L8.5 19.5V16H7a2.5 2.5 0 0 1-2.5-2.5Z" />
          <path d="M10.2 8.6a1.9 1.9 0 1 1 2.9 1.6c-.7.4-1.1.9-1.1 1.6" />
          <path d="M12 14h.01" />
        </>
      )}
      {name === "uts" && (
        <>
          <circle cx="12" cy="12" r="8.3" />
          <path d="M12 3.7a8.3 8.3 0 0 1 0 16.6Z" fill="currentColor" stroke="none" />
        </>
      )}
      {name === "uas" && (
        <>
          <path d="M6 20.5V3.8" />
          <path d="M6 4.8h10.8l-2.1 3.6 2.1 3.6H6" />
          <path d="m8.6 8.4 1.7 1.7 3.1-3.3" />
        </>
      )}
    </svg>
  );
}
