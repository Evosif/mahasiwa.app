"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw } from "lucide-react";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

/** Tandai laporan selesai / buka lagi. */
export function ReportToggle({ id, resolved }: { id: string; resolved: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="flex items-center gap-2">
      {error && <span className="text-xs text-danger">{error}</span>}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await api(`/api/admin/laporan/${id}`, { method: "PATCH", json: { resolved: !resolved } });
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-[13px] font-semibold transition-colors disabled:opacity-50 pointer-coarse:h-11",
          resolved ? "border-line bg-card text-muted hover:text-ink" : "border-success/40 bg-success-soft text-success hover:border-success",
        )}
      >
        {resolved ? <RotateCcw className="size-3.5" /> : <Check className="size-4" />}
        {resolved ? "Buka lagi" : "Tandai selesai"}
      </button>
    </span>
  );
}
