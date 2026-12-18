"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { Button, ErrorText, popupTextarea } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { key: "salah-fakta", label: "Salah fakta" },
  { key: "membingungkan", label: "Membingungkan" },
  { key: "kurang-lengkap", label: "Kurang lengkap" },
  { key: "lainnya", label: "Lainnya" },
];

/**
 * "Laporkan kesalahan" pada isi buatan AI. Untuk catatan bab (`canFix`) pengguna bisa sekaligus meminta AI
 * menulis ulang bab itu sesuai laporannya; `onFixed` dipanggil setelah bab diperbarui.
 */
export function ReportButton({
  materialId,
  kind,
  refIndex,
  canFix = false,
  onFixed,
  className,
}: {
  materialId: string;
  kind: "catatan" | "soal";
  refIndex: number;
  canFix?: boolean;
  onFixed?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [fix, setFix] = useState(canFix);
  const [busy, setBusy] = useState<"" | "kirim" | "perbaiki">("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  function close() {
    setOpen(false);
    setCategory("");
    setMessage("");
    setError("");
    setSent(false);
    setFix(canFix);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy("kirim");
    try {
      await api("/api/reports", { json: { materialId, kind, ref: refIndex, category, message, fix: canFix && fix } });
      if (canFix && fix) {
        setBusy("perbaiki");
        const label = CATEGORIES.find((c) => c.key === category)?.label ?? "";
        await api(`/api/materials/${materialId}/chapters/${refIndex}`, { json: { feedback: [label, message].filter(Boolean).join(": ") } });
        onFixed?.();
        close();
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim laporan");
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted transition-colors hover:text-ink pointer-coarse:h-11", className)}
      >
        <Flag className="size-4" strokeWidth={1.6} /> Laporkan kesalahan
      </button>

      {open && (
        <Modal
          title={sent ? "Terima kasih!" : "Laporkan kesalahan"}
          description={sent ? "Laporanmu kami pakai untuk memperbaiki kualitas AI." : "Bagian mana yang salah atau membingungkan? Laporanmu membantu memperbaiki AI."}
          onClose={close}
          onSubmit={sent ? undefined : submit}
          locked={!!busy}
        >
          {sent ? (
            <div className="mt-6 flex justify-end">
              <Button type="button" size="lg" onClick={close} className="max-sm:w-full">
                Tutup
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Jenis masalah">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    role="radio"
                    aria-checked={category === c.key}
                    onClick={() => setCategory(c.key)}
                    className={cn(
                      "press h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors pointer-coarse:h-11",
                      category === c.key ? "border-primary bg-primary-soft text-primary" : "border-line bg-paper text-ink hover:border-primary/50",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                aria-label="Laporan kesalahan"
                rows={3}
                maxLength={1000}
                placeholder="Contoh: tahun di bagian kedua salah, atau penjelasan rumusnya sulit dipahami."
                className={cn(popupTextarea, "mt-4")}
              />
              {canFix && (
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line bg-paper p-3.5 text-sm">
                  <input type="checkbox" checked={fix} onChange={(e) => setFix(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" />
                  <span>
                    <b className="text-ink">Perbaiki bab ini dengan AI sesuai laporanku</b>
                    <span className="mt-0.5 block text-muted">Catatan bab ditulis ulang (±30–60 detik); editan manualmu di bab ini ikut ditulis ulang.</span>
                  </span>
                </label>
              )}
              {busy === "perbaiki" && <p className="mt-3 text-sm text-muted">AI sedang menulis ulang bab sesuai laporanmu…</p>}
              <div className="mt-3">
                <ErrorText>{error}</ErrorText>
              </div>
              <ModalActions onCancel={close} disabled={!!busy}>
                <Button size="lg" loading={!!busy} disabled={!category}>
                  {canFix && fix ? "Kirim & perbaiki" : "Kirim laporan"}
                </Button>
              </ModalActions>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
