import { Skeleton } from "@/components/ui";

/**
 * Kerangka umum saat pindah menu. Semua halaman aplikasi dirender dinamis (nonce CSP), jadi tanpa ini klik menu
 * terasa "diam" sampai server selesai. Hanya kepala halaman (judul + deskripsi) karena itu satu-satunya bentuk yang
 * sama di semua halaman; isi di bawahnya beda-beda, jadi tidak ditebak (kerangka yang salah bentuk lebih mengganggu).
 * Halaman dengan bentuk tetap punya kerangka sendiri (dashboard/loading.tsx).
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Memuat halaman">
      <Skeleton className="h-[30px] w-52 rounded-xl sm:h-[34px] sm:w-64" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
    </div>
  );
}
