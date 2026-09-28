"use client";

import { useRouter } from "next/navigation";
import { ReportButton } from "@/components/ReportButton";
import { ReviseChapter } from "./ReviseChapter";

/** Di akhir catatan bab: "Revisi dengan AI" dan "Laporkan kesalahan"; setelah AI menulis ulang, halaman dimuat ulang. */
export function ChapterReport({ id, index }: { id: string; index: number }) {
  const router = useRouter();
  return (
    <div className="no-print mt-8 flex flex-wrap items-center justify-end gap-1">
      <ReviseChapter id={id} index={index} onDone={() => router.refresh()} />
      <ReportButton materialId={id} kind="catatan" refIndex={index} canFix onFixed={() => router.refresh()} />
    </div>
  );
}
