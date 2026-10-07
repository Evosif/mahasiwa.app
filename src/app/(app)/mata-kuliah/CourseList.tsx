"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, FileText, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Button, ErrorText, Label } from "@/components/ui";
import { LineInput } from "@/components/LineInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Modal, ModalActions } from "@/components/Modal";
import { Mascot } from "@/components/Mascot";
import { FolderIcon } from "@/components/NoteIcons";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export type CourseItem = { id: string; name: string; notes: number };

const PAGE = 12;
const iconBtn = "grid size-9 place-items-center rounded-full text-muted transition-colors pointer-coarse:size-[44px]";

/** Popup isi nama mata kuliah (tambah baru / ganti nama). */
function CourseDialog({ title, initial = "", onSave, onClose }: { title: string; initial?: string; onSave: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(name);
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} onSubmit={submit} locked={saving}>
      <div className="mt-5">
        <Label htmlFor="course-name">Nama mata kuliah</Label>
        {/* Gaya kolom popup seperti "Tautan video" di Materi Baru; teks 16px di HP supaya iOS tidak zoom */}
        <LineInput
          id="course-name"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Contoh: Pengantar Ekonomi"
          required
          submitOnEnter
          className="h-12 leading-12 w-full rounded-2xl border-2 border-line bg-paper/60 px-4 text-[16px] text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15 sm:text-sm"
        />
      </div>
      {error && <div className="mt-4"><ErrorText>{error}</ErrorText></div>}
      <ModalActions onCancel={onClose} disabled={saving}>
        <Button type="submit" size="lg" loading={saving} disabled={!name.trim() || name.trim() === initial}>Simpan</Button>
      </ModalActions>
    </Modal>
  );
}

/** Tombol "Tambah" di kepala halaman Mata Kuliah. */
export function NewCourseButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
      >
        <Plus className="size-5" /> Tambah
      </button>
      {open && (
        <CourseDialog
          title="Tambah Mata Kuliah"
          onSave={async (name) => {
            await api("/api/courses", { json: { name } });
            router.refresh();
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

/** Kolom cari + kartu mata kuliah (ubah nama & hapus) + halaman. */
export function CourseList({ items }: { items: CourseItem[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CourseItem | null>(null);
  const [deleting, setDeleting] = useState<CourseItem | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term ? items.filter((c) => c.name.toLowerCase().includes(term)) : items;
  }, [items, q]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages);
  const shown = list.slice((current - 1) * PAGE, current * PAGE);
  const pageBtn = "grid size-11 place-items-center rounded-full border font-semibold transition";

  return (
    <>
      <div className="fade-up relative mb-6" style={{ animationDelay: "40ms" }}>
        <Search className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <LineInput
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          enterKeyHint="search"
          placeholder="Cari mata kuliah…"
          aria-label="Cari mata kuliah"
          className={cn("h-11 leading-11 w-full rounded-full border border-line bg-card pl-12 text-[16px] outline-none transition focus:border-primary sm:text-sm", q ? "pr-12" : "pr-5")}
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setPage(1);
            }}
            aria-label="Hapus pencarian"
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            <X className="size-[18px]" />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-14 text-center" style={{ animationDelay: "80ms" }}>
          <Mascot pose="peek" />
          <h2 className="mt-3 text-lg font-bold">Belum ada mata kuliah</h2>
          <p className="mt-1.5 max-w-md text-sm text-muted">Tambah mata kuliah, lalu pilih saat membuat materi baru supaya materimu tersusun rapi.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada mata kuliah yang cocok.</p>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <div key={c.id} className="lift group relative flex min-w-0 flex-col rounded-3xl border-2 border-line bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="icon-hop grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                  <FolderIcon className="size-[22px]" />
                </span>
                <div className="relative z-10 -mr-1.5 -mt-1.5 flex gap-0.5">
                  <button type="button" onClick={() => setEditing(c)} aria-label={`Ganti nama ${c.name}`} title="Ganti nama" className={cn(iconBtn, "hover:text-ink")}>
                    <Pencil className="size-5" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(c)}
                    aria-label={`Hapus ${c.name}`}
                    title="Hapus"
                    className={cn(iconBtn, "hover:text-danger")}
                  >
                    <Trash2 className="size-5" strokeWidth={1.6} />
                  </button>
                </div>
              </div>
              <Link
                href={`/mata-kuliah/${c.id}`}
                className="mt-4 truncate text-lg font-bold transition-colors after:absolute after:inset-0 after:rounded-3xl group-hover:text-primary"
              >
                {c.name}
              </Link>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                <FileText className="size-4" strokeWidth={1.6} /> {c.notes} materi
              </p>
            </div>
          ))}
        </div>
      )}

      {list.length > 0 && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              aria-label="Halaman sebelumnya"
              className={cn(pageBtn, "border-line bg-card text-muted hover:text-ink disabled:opacity-40 disabled:hover:text-muted")}
            >
              <ChevronLeft className="size-5" />
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                aria-current={n === current ? "page" : undefined}
                className={cn(pageBtn, n === current ? "btn-3d border-transparent bg-primary text-on-primary" : "border-line bg-card text-muted hover:text-ink")}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current === pages}
              aria-label="Halaman berikutnya"
              className={cn(pageBtn, "border-line bg-card text-muted hover:text-ink disabled:opacity-40 disabled:hover:text-muted")}
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
          <p className="text-sm text-muted">
            Menampilkan {(current - 1) * PAGE + 1}–{Math.min(current * PAGE, list.length)} dari {list.length}
          </p>
        </div>
      )}

      {editing && (
        <CourseDialog
          title="Ganti Nama Mata Kuliah"
          initial={editing.name}
          onSave={async (name) => {
            await api(`/api/courses/${editing.id}`, { method: "PATCH", json: { name } });
            router.refresh();
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Hapus Mata Kuliah?"
        message={
          <>
            <b className="font-semibold text-ink">{deleting?.name}</b> akan dihapus. Materi yang memakai mata kuliah ini tidak ikut terhapus.
          </>
        }
        onConfirm={async () => {
          await api(`/api/courses/${deleting!.id}`, { method: "DELETE" });
          setDeleting(null);
          router.refresh();
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
