"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Share2, Sparkles, Trash2 } from "lucide-react";
import { Button, ErrorText, popupField, popupLabel } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Modal, ModalActions } from "@/components/Modal";
import { CourseSelect } from "@/components/CourseSelect";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { ShareDialog } from "./ShareDialog";

const iconBtn = "grid size-10 place-items-center rounded-full text-muted transition-colors pointer-coarse:size-[44px]";

/** Tombol bagikan, ubah (judul + mata kuliah) dan hapus di samping judul materi. */
export function MaterialActions({
  id, title, subject, subjects, chapters, cards,
}: { id: string; title: string; subject: string; subjects: string[]; chapters: string[]; cards: number }) {
  const router = useRouter();
  const [sharing, setSharing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  async function remove() {
    await api(`/api/materials/${id}`, { method: "DELETE" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="no-print -mr-2 flex shrink-0 gap-0.5">
      <button type="button" onClick={() => setSharing(true)} aria-label="Bagikan catatan" title="Bagikan" className={cn(iconBtn, "hover:text-ink")}>
        <Share2 className="size-5" strokeWidth={1.6} />
      </button>
      <button type="button" onClick={() => setEditing(true)} aria-label="Ubah judul & mata kuliah" title="Ubah" className={cn(iconBtn, "hover:text-ink")}>
        <Pencil className="size-5" strokeWidth={1.6} />
      </button>
      <button type="button" onClick={() => setAsking(true)} aria-label="Hapus materi" title="Hapus" className={cn(iconBtn, "hover:text-danger")}>
        <Trash2 className="size-5" strokeWidth={1.6} />
      </button>
      {sharing && <ShareDialog id={id} title={title} chapters={chapters} cards={cards} onClose={() => setSharing(false)} />}
      {editing && (
        <EditDialog
          id={id}
          title={title}
          subject={subject}
          subjects={subjects}
          onClose={() => setEditing(false)}
          onRegenerate={() => {
            setEditing(false);
            setRegenerating(true);
          }}
        />
      )}
      <ConfirmDialog
        open={regenerating}
        tone="primary"
        title="Buat ulang semua catatan?"
        message="AI menyusun ulang bab dan menulis catatan baru sesuai cara belajarmu (1–3 menit). Editan catatan dan progres baca materi ini akan diganti."
        confirmLabel="Buat ulang"
        onConfirm={async () => {
          await api(`/api/materials/${id}/retry`, { method: "POST" });
          setRegenerating(false);
          router.refresh();
        }}
        onClose={() => setRegenerating(false)}
      />
      <ConfirmDialog
        open={asking}
        title="Hapus materi ini?"
        message={<>Materi <b className="text-ink">{title}</b> beserta flashcard, kuis, dan riwayat tutor-nya akan dihapus permanen.</>}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}

function EditDialog({
  id, title, subject, subjects, onClose, onRegenerate,
}: { id: string; title: string; subject: string; subjects: string[]; onClose: () => void; onRegenerate: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(title);
  const [course, setCourse] = useState(subject);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api(`/api/materials/${id}`, { method: "PATCH", json: { title: name, subject: course } });
      router.refresh();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal title="Ubah Materi" onClose={onClose} onSubmit={save} locked={saving}>
      <div className="mt-5">
        <label htmlFor="material-title" className={popupLabel}>Judul</label>
        <input id="material-title" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required className={popupField} />
        <span className={cn(popupLabel, "mt-4")}>Mata kuliah</span>
        <CourseSelect courses={subjects} value={course} onChange={setCourse} />
      </div>
      <button
        type="button"
        onClick={onRegenerate}
        className="press mt-5 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-paper px-4 py-3 text-left text-sm transition-colors hover:border-primary/50 pointer-coarse:min-h-[44px]"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
          <Sparkles className="size-5" strokeWidth={1.8} />
        </span>
        <span>
          <b className="block font-bold">Buat ulang semua catatan dengan AI</b>
          <span className="text-muted">Bab & catatan baru yang disesuaikan dengan cara belajarmu.</span>
        </span>
      </button>
      {error && <div className="mt-4"><ErrorText>{error}</ErrorText></div>}
      <ModalActions onCancel={onClose} disabled={saving}>
        <Button type="submit" size="lg" loading={saving} disabled={!name.trim()}>Simpan</Button>
      </ModalActions>
    </Modal>
  );
}
