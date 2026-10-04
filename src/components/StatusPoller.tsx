"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mascot } from "./Mascot";
import { Card } from "./ui";

/** Tampilkan status "sedang diproses" dan refresh halaman begitu prosesnya selesai. */
export function StatusPoller({
  id,
  endpoint = `/api/materials/${id}`,
  title = "AI sedang membaca materimu…",
  description = "AI menyusun bab lalu menulis catatan tiap bab sesuai profil belajarmu. Biasanya 1–3 menit tergantung panjang materi. Halaman akan diperbarui otomatis.",
}: {
  id: string;
  endpoint?: string;
  title?: string;
  description?: string;
}) {
  const router = useRouter();
  const [progress, setProgress] = useState("");
  useEffect(() => {
    const t = setInterval(async () => {
      // Koneksi putus sesaat: abaikan, coba lagi di detak berikutnya
      const data = await fetch(endpoint)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
      if (!data) return;
      if (typeof data.progress === "string") setProgress(data.progress);
      if (data.status !== "processing") {
        clearInterval(t);
        router.refresh();
      }
    }, 3000);
    return () => clearInterval(t);
  }, [endpoint, router]);

  return (
    <Card className="flex flex-col items-center py-14 text-center">
      <Mascot pose="laptop" size="lg" />
      <p className="mt-3 text-lg font-bold">{title}</p>
      {progress && <p className="mt-1 text-sm font-semibold text-primary" aria-live="polite">{progress}</p>}
      <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
    </Card>
  );
}
