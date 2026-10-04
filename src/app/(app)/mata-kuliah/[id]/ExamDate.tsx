"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { Button, ErrorText, Label } from "@/components/ui";
import { Dropdown } from "@/components/Dropdown";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { dayWIB, todayWIB } from "@/lib/date";

const LABELS = ["UTS", "UAS", "Kuis", "Ujian"];
const field =
  "h-[45px] w-full rounded-2xl border-2 border-line bg-paper/60 px-4 text-[16px] text-ink outline-none transition-colors focus:border-primary sm:text-sm";

/** Tanggal ujian mata kuliah: pil hitung mundur + popup untuk mengatur/menghapus. */
export function ExamDate({ courseId, date, label, countdown }: { courseId: string; date: string | null; label: string; countdown: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Tanggal disimpan sebagai tengah malam WIB (= 17.00 UTC hari sebelumnya): ambil tanggal WIB-nya, bukan potongan ISO (UTC)
  const [value, setValue] = useState(date ? dayWIB(date) : "");
  const [kind, setKind] = useState(label || "UTS");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [today] = useState(() => todayWIB());

  async function save(clear = false) {
    setBusy(true);
    setError("");
    try {
      await api(`/api/courses/${courseId}/exam`, { method: "PUT", json: clear ? { date: null } : { date: value, label: kind } });
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          countdown
            ? "inline-flex h-9 items-center gap-1.5 rounded-full bg-sun-soft px-3.5 text-[13px] font-bold text-sun transition hover:brightness-95 pointer-coarse:h-11"
            : "inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-dashed border-line px-3.5 text-[13px] font-semibold text-muted transition-colors hover:border-primary/50 hover:text-ink pointer-coarse:h-11"
        }
      >
        <CalendarClock className="size-4" />
        {countdown ? `${label} ${countdown}` : "Atur tanggal ujian"}
      </button>
      {open && (
        <Modal
          title="Tanggal ujian"
          description="Hitung mundurnya tampil di Dashboard supaya kamu bisa mengatur waktu belajar."
          onClose={() => !busy && setOpen(false)}
          onSubmit={(e) => {
            e.preventDefault();
            if (value) save();
          }}
          locked={busy}
        >
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_140px]">
            <div>
              <Label htmlFor="exam-date">Tanggal</Label>
              <input id="exam-date" type="date" min={today} value={value} onChange={(e) => setValue(e.target.value)} className={field} required />
            </div>
            <div>
              <Label>Jenis</Label>
              <Dropdown value={kind} onChange={setKind} options={LABELS.map((l) => ({ value: l, label: l }))} className={field} aria-label="Jenis ujian" />
            </div>
          </div>
          <div className="mt-3">
            <ErrorText>{error}</ErrorText>
          </div>
          {date && (
            <button type="button" onClick={() => save(true)} disabled={busy} className="mt-3 text-sm font-semibold text-danger hover:underline disabled:opacity-50">
              Hapus tanggal ujian
            </button>
          )}
          <ModalActions onCancel={() => setOpen(false)} disabled={busy}>
            <Button size="lg" loading={busy} disabled={!value}>
              Simpan
            </Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
