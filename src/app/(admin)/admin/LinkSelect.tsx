"use client";

import { useRouter } from "next/navigation";
import { Dropdown } from "@/components/Dropdown";

/** Dropdown filter yang berpindah alamat (untuk pilihan yang terlalu banyak bagi tombol bersegmen). */
export function LinkSelect({ value, options, label, className }: { value: string; options: { value: string; label: string; href: string }[]; label: string; className?: string }) {
  const router = useRouter();
  return (
    <div className={className}>
      <Dropdown
        value={value}
        options={options.map(({ value, label }) => ({ value, label }))}
        onChange={(v) => router.push(options.find((o) => o.value === v)!.href, { scroll: false })}
        aria-label={label}
        className="h-11 rounded-2xl border-2 border-line bg-card px-4 text-sm font-semibold pointer-coarse:h-[46px] dark:bg-raised"
      />
    </div>
  );
}
