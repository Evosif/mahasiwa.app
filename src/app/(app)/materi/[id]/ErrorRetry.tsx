"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { api } from "@/lib/fetcher";

export function ErrorRetry({ id, error }: { id: string; error: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <Card className="flex flex-col items-center py-12 text-center">
      <TriangleAlert className="size-10 text-danger" />
      <p className="mt-3 text-lg font-bold">Gagal memproses materi</p>
      <p className="mt-1 max-w-lg text-sm text-muted">{error || "Terjadi kesalahan saat menghubungi AI."}</p>
      <Button
        className="mt-4"
        loading={loading}
        onClick={async () => {
          setLoading(true);
          await api(`/api/materials/${id}/retry`, { method: "POST" });
          router.refresh();
        }}
      >
        Coba lagi
      </Button>
    </Card>
  );
}
