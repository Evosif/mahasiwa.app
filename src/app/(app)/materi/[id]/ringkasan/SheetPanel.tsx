"use client";

import { useEffect, useRef, useState } from "react";
import { Printer, RotateCcw, TriangleAlert } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { api } from "@/lib/fetcher";

/** Ringkasan Kilat: dibuat otomatis saat pertama dibuka, bisa dicetak / dibuat ulang; banner bila catatan sudah berubah. */
export function SheetPanel({ id, title, initial, stale }: { id: string; title: string; initial: string; stale: boolean }) {
  const [md, setMd] = useState(initial);
  const [old, setOld] = useState(stale);
  const [busy, setBusy] = useState(!initial);
  const [error, setError] = useState("");
  const started = useRef(false);

  async function generate(force = false) {
    setBusy(true);
    setError("");
    try {
      const res = await api<{ md: string }>(`/api/materials/${id}/summary-sheet`, { json: { force } });
      setMd(res.md);
      setOld(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat ringkasan");
    } finally {
      setBusy(false);
    }
  }

  // Pertama kali dibuka: langsung dibuat (tanpa perlu menekan tombol)
  useEffect(() => {
    if (initial || started.current) return;
    started.current = true;
    api<{ md: string }>(`/api/materials/${id}/summary-sheet`, { json: {} })
      .then((res) => setMd(res.md))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }, [id, initial]);

  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={() => window.print()} disabled={!md || busy}>
          <Printer className="size-4" /> Cetak / simpan PDF
        </Button>
        <Button size="lg" variant="secondary" onClick={() => generate(true)} loading={busy && !!md} disabled={busy} className="btn-3d-line border-2">
          {!busy && <RotateCcw className="size-4" />} Buat ulang
        </Button>
      </div>
      {old && !busy && (
        <p className="no-print mb-4 flex items-start gap-2 rounded-2xl bg-sun-soft px-4 py-2.5 text-sm text-sun">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            Catatan sudah berubah sejak ringkasan ini dibuat.{" "}
            <button type="button" onClick={() => generate(true)} className="font-bold underline underline-offset-2">
              Perbarui
            </button>
          </span>
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      {busy && !md ? (
        <div className="space-y-3 rounded-3xl border-2 border-line bg-card p-5" aria-live="polite">
          <p className="text-sm font-semibold">AI sedang merangkum inti tiap bab…</p>
          {[90, 75, 85, 60, 80].map((w, i) => (
            <span key={i} className="block h-3.5 animate-pulse rounded-full bg-raised" style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : (
        md && (
          <article className="rounded-3xl border-2 border-line bg-card p-5 sm:p-7">
            <h2 className="mb-4 hidden text-xl font-bold print:block">Ringkasan Kilat: {title}</h2>
            <Markdown className="max-w-none [--reading-size:15px]">{md}</Markdown>
          </article>
        )
      )}
    </>
  );
}
