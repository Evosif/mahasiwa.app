import { Skeleton } from "@/components/ui";

/** Kerangka Dashboard: sapaan + tombol, 4 kartu statistik, Level & Target Harian, lalu kartu materi (sama dengan page.tsx). */
export default function Loading() {
  return (
    <div role="status" aria-label="Memuat Dashboard">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Skeleton className="h-[30px] w-60 rounded-xl sm:h-[40px] sm:w-80" />
          <Skeleton className="mt-3 h-3.5 w-40" />
        </div>
        <Skeleton className="h-[46px] w-36 rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-3.5 sm:p-5">
            <Skeleton className="size-11" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-6 w-12 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <div className="skeleton-card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-2.5 w-40" />
            </div>
          </div>
          <Skeleton className="mt-5 h-3 w-full" />
          <Skeleton className="mt-4 h-3 w-32" />
        </div>
        <div className="skeleton-card flex items-center gap-4 p-5 sm:p-6">
          <Skeleton className="size-[76px]" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
      </div>
      <Skeleton className="mb-4 mt-9 h-6 w-36 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton-card h-[188px] p-5">
            <Skeleton className="size-11" />
            <Skeleton className="mt-5 h-5 w-4/5 rounded-lg" />
            <Skeleton className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
