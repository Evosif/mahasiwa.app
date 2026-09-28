"use client";

import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";
import { Dropdown } from "@/components/Dropdown";

/** Pilihan papan (Semua Mahasiswa / Kampus Saya / Antarkampus); nilai tiap opsi adalah URL tujuannya. */
export function ScopePicker({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  return (
    <div className="relative min-w-0 flex-1">
      <Trophy className="pointer-events-none absolute left-4 top-1/2 z-10 size-[18px] -translate-y-1/2 text-primary" aria-hidden />
      <Dropdown
        value={value}
        options={options}
        onChange={(href) => router.push(href)}
        aria-label="Pilih papan peringkat"
        className="h-12 rounded-2xl border-2 border-line bg-card pl-12 pr-4 text-sm font-semibold transition-colors hover:border-primary/50"
      />
    </div>
  );
}
