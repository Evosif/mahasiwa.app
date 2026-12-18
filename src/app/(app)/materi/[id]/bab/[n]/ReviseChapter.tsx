"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button, ErrorText, popupTextarea } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

const PRESETS = [
  { key: "jelas", label: "Perjelas & sederhanakan", instruction: "Buat seluruh catatan bab lebih jelas dan sederhana untuk orang awam." },
  { key: "contoh", label: "Tambah contoh nyata", instruction: "Tambahkan contoh nyata dari materi untuk setiap konsep penting." },
  { key: "lengkap", label: "Lengkapi yang kurang", instruction: "Lengkapi penjelasan yang masih kurang, terutama kenapa dan bagaimana, sampai tuntas." },
  { key: "ringkas", label: "Lebih ringkas", instruction: "Buat lebih ringkas dan padat tanpa membuang gagasan penting." },
  { key: "benar", label: "Periksa kebenaran", instruction: "Periksa kebenaran isi terhadap materi sumber dan perbaiki yang keliru." },
];

/** "Revisi dengan AI": tulis ulang seluruh catatan bab sesuai pilihan/perintah pengguna, lalu muat ulang halaman. */
export function ReviseChapter({ id, index, onDone }: { id: string; index: number; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (busy) return;
    setOpen(false);
    setPicked([]);
    setCustom("");
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const feedback = [...PRESETS.filter((p) => picked.includes(p.key)).map((p) => p.instruction), custom.trim()].filter(Boolean).join(" ");
    if (!feedback) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/materials/${id}/chapters/${index}`, { json: { feedback } });
      setBusy(false);
      close();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI gagal merevisi bab");
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-soft pointer-coarse:h-11"
      >
        <Sparkles className="size-4" strokeWidth={1.8} /> Revisi dengan AI
      </button>
      {open && (
        <Modal title="Revisi catatan bab dengan AI" description="Pilih yang ingin diperbaiki. AI menulis ulang catatan bab ini (±30–60 detik)." onClose={close} onSubmit={submit} locked={busy}>
          <div className="mt-5 flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const on = picked.includes(p.key);
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((x) => (on ? x.filter((k) => k !== p.key) : [...x, p.key]))}
                  className={cn(
                    "press h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors pointer-coarse:h-11",
                    on ? "border-primary bg-primary-soft text-primary" : "border-line bg-paper text-ink hover:border-primary/50",
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <textarea
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            aria-label="Perintah revisi bab"
            rows={3}
            maxLength={600}
            placeholder="Atau tulis sendiri, mis. tambahkan tabel perbandingan Orde Lama dan Orde Baru."
            className={cn(popupTextarea, "mt-4 min-h-24")}
          />
          <p className="mt-2 text-xs text-muted">Editan manualmu di bab ini ikut ditulis ulang, tapi isi yang benar dipertahankan.</p>
          {busy && <p className="mt-3 text-sm text-muted">AI sedang merevisi catatan bab…</p>}
          <div className="mt-3">
            <ErrorText>{error}</ErrorText>
          </div>
          <ModalActions onCancel={close} disabled={busy}>
            <Button size="lg" loading={busy} disabled={!picked.length && !custom.trim()}>
              Revisi sekarang
            </Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
