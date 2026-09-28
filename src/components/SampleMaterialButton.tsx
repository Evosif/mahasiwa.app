"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { upload } from "@/lib/fetcher";
import { SAMPLE_SUBJECT, SAMPLE_TEXT } from "@/lib/sample-material";
import { cn } from "@/lib/utils";

/** "Coba dengan materi contoh": buat materi dari teks contoh supaya pengguna baru langsung merasakan semua fitur. */
export function SampleMaterialButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("text", SAMPLE_TEXT);
      form.set("subject", SAMPLE_SUBJECT);
      form.set("mode", "standar");
      const { id } = await upload<{ id: string }>("/api/materials", form);
      router.push(`/materi/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat materi contoh");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={create} disabled={busy} className={cn("inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:opacity-60", className)}>
        <Sparkles className="size-4" /> {busy ? "Menyiapkan materi contoh…" : "Coba dengan materi contoh"}
      </button>
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </>
  );
}
