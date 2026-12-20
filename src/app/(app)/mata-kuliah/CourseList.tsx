"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Button, ErrorText, popupField } from "@/components/ui";
import { LineInput } from "@/components/LineInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Modal, ModalActions } from "@/components/Modal";
import { FlatFolder, toneFor, type FlatTone } from "@/components/FlatIcon";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

/** `exam` = hitung mundur ujian terdekat yang belum lewat, mis. "UTS 5 hari lagi". */
export type CourseItem = { id: string; name: string; notes: number; predictions: number; exam: string | null };

const PAGE = 12;
const iconBtn = "grid size-9 place-items-center rounded-full text-muted transition-colors pointer-coarse:size-[44px]";

/** Popup isi nama mata kuliah (tambah baru / ganti nama): ikon map flat + satu kolom, tanpa label & deskripsi
 *  karena judul popup sudah menjelaskan isinya. */
function CourseDialog({ title, tone, initial = "", onSave, onClose }: { title: string; tone: FlatTone; initial?: string; onSave: (name: string) => Promise<void>; onClose: () => void }) {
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
    <Modal title={title} icon={<FlatFolder tone={tone} className="size-10" />} onClose={onClose} onSubmit={submit} locked={saving}>
      <LineInput
        autoFocus
        aria-label="Nama mata kuliah"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        placeholder="Mis. Pengantar Ekonomi"
        required
        submitOnEnter
        className={cn(popupField, "mt-5 leading-[3rem]")}
      />
      {error && <div className="mt-3"><ErrorText>{error}</ErrorText></div>}
      <ModalActions onCancel={onClose} disabled={saving}>
        <Button type="submit" size="lg" loading={saving} disabled={!name.trim() || name.trim() === initial}>Simpan</Button>
      </ModalActions>
    </Modal>
  );
}

/** Tombol "Tambah Mata Kuliah" di pita kepala halaman. */
export function NewCourseButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hero-cta inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-primary-ink"
      >
        <Plus className="size-5" strokeWidth={2.5} /> Tambah Mata Kuliah
      </button>
      {open && (
        <CourseDialog
          title="Tambah Mata Kuliah"
          tone="blue"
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
export function CourseList({ items, variant = 1 }: { items: CourseItem[]; variant?: 1 | 2 }) {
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
        // tanpa maskot: Maha sudah ada di pita kepala (satu maskot per layar)
        <div className="fade-up flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-12 text-center" style={{ animationDelay: "80ms" }}>
          <FlatFolder tone="blue" className="size-14" />
          <h2 className="mt-3 text-lg font-bold">Belum ada mata kuliah</h2>
          <p className="mt-1 max-w-sm text-sm text-muted">Pilih mata kuliahnya saat membuat materi supaya tersusun rapi.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada mata kuliah yang cocok.</p>
      ) : (
        <>
        {/* varian 2 (HP): ubin map dua kolom, seperti membuka folder */}
        {variant === 2 && (
          <div className="stagger grid grid-cols-2 gap-3 sm:hidden">
            {shown.map((c) => (
              <div key={c.id} className="lift group relative flex min-w-0 flex-col rounded-2xl border-2 border-line bg-card p-3.5">
                <div className="flex items-start justify-between">
                  <FlatFolder tone={toneFor(c.id)} className="size-10" />
                  <div className="relative z-10 -mr-2 -mt-2 flex">
                    <button type="button" onClick={() => setEditing(c)} aria-label={`Ganti nama ${c.name}`} title="Ganti nama" className={cn(iconBtn, "hover:text-ink")}>
                      <Pencil className="size-4" strokeWidth={1.6} />
                    </button>
                    <button type="button" onClick={() => setDeleting(c)} aria-label={`Hapus ${c.name}`} title="Hapus" className={cn(iconBtn, "hover:text-danger")}>
                      <Trash2 className="size-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
                <Link href={`/mata-kuliah/${c.id}`} className="mt-2.5 line-clamp-2 text-[14.5px] font-bold leading-snug [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-2xl">
                  {c.name}
                </Link>
                <span className="tabular mt-auto pt-1.5 text-[12.5px] text-muted">
                  {c.notes} materi{c.predictions > 0 && ` · ${c.predictions} prediksi`}
                </span>
                {c.exam && (
                  <span className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-full bg-sun-soft px-2 py-px text-[11.5px] font-bold text-sun">
                    <CalendarClock className="size-3" /> {c.exam}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
        {/* HP: baris ringkas dalam satu kartu (12 kartu tinggi terasa panjang digulir); sm+: grid kartu */}
        <div className={cn("fade-up overflow-hidden rounded-3xl border-2 border-line bg-card divide-y-2 divide-line sm:hidden", variant === 2 && "hidden")}>
          {shown.map((c) => (
            <div key={c.id} className="relative flex min-h-[64px] items-center gap-3 py-2 pl-4 pr-1.5 transition-colors active:bg-raised">
              <FlatFolder tone={toneFor(c.id)} className="size-10" />
              <Link href={`/mata-kuliah/${c.id}`} className="min-w-0 flex-1 after:absolute after:inset-0">
                <span className="block truncate text-[15px] font-bold text-ink">{c.name}</span>
                <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted">
                  <span className="tabular truncate">
                    {c.notes} materi{c.predictions > 0 && ` · ${c.predictions} prediksi`}
                  </span>
                  {c.exam && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sun-soft px-2 py-px text-[12px] font-bold text-sun">
                      <CalendarClock className="size-3" /> {c.exam}
                    </span>
                  )}
                </span>
              </Link>
              <div className="relative z-10 flex shrink-0">
                <button type="button" onClick={() => setEditing(c)} aria-label={`Ganti nama ${c.name}`} title="Ganti nama" className={cn(iconBtn, "hover:text-ink")}>
                  <Pencil className="size-[18px]" strokeWidth={1.6} />
                </button>
                <button type="button" onClick={() => setDeleting(c)} aria-label={`Hapus ${c.name}`} title="Hapus" className={cn(iconBtn, "hover:text-danger")}>
                  <Trash2 className="size-[18px]" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="stagger hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <div key={c.id} className="lift group relative flex min-w-0 flex-col rounded-3xl border-2 border-line bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <FlatFolder tone={toneFor(c.id)} className="icon-hop size-12" />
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
                className="mt-3 line-clamp-2 text-lg font-bold leading-snug transition-colors [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-3xl group-hover:text-primary"
              >
                {c.name}
              </Link>
              <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-3 text-[13px]">
                <span className="tabular text-muted">
                  {c.notes} materi{c.predictions > 0 && ` · ${c.predictions} prediksi`}
                </span>
                {c.exam && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-2.5 py-0.5 font-bold text-sun">
                    <CalendarClock className="size-3.5" /> {c.exam}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        </>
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
          tone={toneFor(editing.id)}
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
