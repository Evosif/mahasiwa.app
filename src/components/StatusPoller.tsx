"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Card } from "./ui";

/** Tampilkan status "sedang diproses" dan refresh halaman begitu materi siap. */
export function StatusPoller({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      const res = await fetch(`/api/materials/${id}`);
      if (!res.ok) return;
      const { status } = await res.json();
      if (status !== "processing") {
        clearInterval(t);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(t);
  }, [id, router]);

  return (
    <Card className="flex flex-col items-center py-14 text-center">
      <Loader2 className="size-10 animate-spin text-primary" />
      <p className="mt-4 text-lg font-bold">AI sedang membaca materimu…</p>
      <p className="mt-1 max-w-md text-sm text-muted">
        Ringkasan dan istilah penting sedang dibuat. Biasanya 20 detik – 2 menit tergantung panjang materi. Halaman akan
        diperbarui otomatis.
      </p>
    </Card>
  );
}
