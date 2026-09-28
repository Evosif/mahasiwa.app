"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Trash2 } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { api } from "@/lib/fetcher";

/** Buat ulang prediksi dari soal lama yang sama (juga untuk mencoba lagi setelah gagal). */
export function RegenerateButton({ id, label = "Buat ulang", variant = "secondary" }: { id: string; label?: string; variant?: "primary" | "secondary" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        variant={variant}
        className="rounded-2xl"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          setError("");
          try {
            await api(`/api/exam-predictions/${id}/retry`, { method: "POST" });
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
            setLoading(false);
          }
        }}
      >
        {!loading && <RefreshCw className="size-4" />} {label}
      </Button>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

export function PredictionActions({ id, title, ready }: { id: string; title: string; ready: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);

  async function remove() {
    await api(`/api/exam-predictions/${id}`, { method: "DELETE" });
    router.push("/ujian");
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      {ready && <RegenerateButton id={id} />}
      <Button variant="secondary" className="rounded-2xl" aria-label="Hapus prediksi" onClick={() => setAsking(true)}>
        <Trash2 className="size-4 text-danger" />
      </Button>
      <ConfirmDialog
        open={asking}
        title="Hapus prediksi ini?"
        message={<>Koleksi <b className="text-ink">{title}</b> beserta semua soal prediksinya akan dihapus permanen.</>}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}
