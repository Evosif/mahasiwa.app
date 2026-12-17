"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMarkCurrentChapter } from "@/lib/current-chapter";

/**
 * - Menampilkan judul bab ini di sidebar (di bawah "Bab").
 * - Menandai bab selesai dibaca otomatis setelah akhir bab terlihat ±4 detik (bukan sekadar lewat saat menggulir).
 * - ←/→ di keyboard pindah bab (kecuali saat mengetik di editor/kolom isian).
 */
export function ReadTracker({
  id, index, title, done, prevHref, nextHref,
}: { id: string; index: number; title: string; done: boolean; prevHref: string | null; nextHref: string | null }) {
  const router = useRouter();
  const end = useRef<HTMLDivElement>(null);
  useMarkCurrentChapter(`/materi/${id}/bab/${index + 1}`, title);

  useEffect(() => {
    if (done || !end.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let sent = false;
    const io = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (!entry.isIntersecting || sent) return;
      timer = setTimeout(async () => {
        try {
          const res = await fetch(`/api/materials/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ readChapter: index }),
          });
          if (res.ok) {
            sent = true;
            io.disconnect();
          }
        } catch {
          // gagal jaringan: biarkan observer mencoba lagi saat visibilitas akhir bab berubah
        }
      }, 4000);
    });
    io.observe(end.current);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [id, index, done]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.altKey || e.ctrlKey || e.metaKey || el.closest("input, textarea, [contenteditable=true]")) return;
      if (e.key === "ArrowLeft" && prevHref) router.push(prevHref);
      if (e.key === "ArrowRight" && nextHref) router.push(nextHref);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, prevHref, nextHref]);

  return <div ref={end} aria-hidden className="h-px" />;
}
