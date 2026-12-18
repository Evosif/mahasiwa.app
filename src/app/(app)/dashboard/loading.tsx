import { Skeleton } from "@/components/ui";

/** Kerangka Dashboard: pita sambutan, "Hari ini" (3 baris meteran), "Ringkasan" (2×2), lalu kartu materi (sama dengan page.tsx). */
export default function Loading() {
  return (
    <div role="status" aria-label="Memuat Dashboard">
      <div className="skeleton mb-8 h-[236px] !rounded-[28px] sm:h-[250px]" />
      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <Skeleton className="mb-3 h-3 w-16" />
          <div className="skeleton-card divide-y-2 divide-line">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-4 sm:px-5">
                <Skeleton className="size-10" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="mb-3 h-3 w-20" />
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 sm:p-4">
                <Skeleton className="size-10 sm:size-11" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-12 rounded-lg" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Skeleton className="mb-4 mt-10 h-6 w-36 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton-card h-[188px] p-5">
            <Skeleton className="size-11 !rounded-2xl" />
            <Skeleton className="mt-5 h-5 w-4/5 rounded-lg" />
            <Skeleton className="mt-3 h-3 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
