"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Undo2 } from "lucide-react";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

/** Tandai / hapus tanda "akun uji" (dikecualikan dari analisa). */
export function InternalToggle({ id, internal, compact }: { id: string; internal: boolean; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="inline-flex items-center gap-2">
      {error && <span className="text-xs text-danger">{error}</span>}
      <button
        type="button"
        disabled={busy}
        title="Akun uji tidak dihitung di analisa admin"
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await api(`/api/admin/pengguna/${id}`, { json: { action: "internal", internal: !internal } });
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border-2 border-line bg-card font-semibold transition-colors hover:border-primary/50 disabled:opacity-50",
          compact ? "h-9 px-3.5 text-[13px] pointer-coarse:h-11" : "h-10 px-4 text-[13px] pointer-coarse:h-11",
        )}
      >
        {internal ? <Undo2 className="size-4" strokeWidth={1.8} /> : <FlaskConical className="size-4" strokeWidth={1.8} />}
        {internal ? "Hitung lagi di analisa" : "Tandai akun uji"}
      </button>
    </span>
  );
}
