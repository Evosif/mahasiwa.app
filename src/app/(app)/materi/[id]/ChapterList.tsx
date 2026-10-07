"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, CircleCheck, Ellipsis, Pencil, Plus, Trash2 } from "lucide-react";
import { BabIcon } from "@/components/NoteIcons";
import { Button, ErrorText, Input, Label } from "@/components/ui";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Modal, ModalActions } from "@/components/Modal";
import { api } from "@/lib/fetcher";
import { MIN_READ_WORDS } from "@/lib/chapters";
import { cn } from "@/lib/utils";

type Item = { key: string; title: string };
type Drag = { key: string; from: number; to: number; dy: number; shift: number };

const row = "flex min-h-[64px] items-center gap-3 rounded-3xl border-2 border-line bg-card px-3 py-3 sm:gap-4 sm:px-4 sm:py-3.5";
const iconBtn = "grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors pointer-coarse:size-[44px]";

/**
 * Daftar bab halaman materi. Tombol "Ubah" (seperti pelajarin.ai): seret ⋯ untuk mengurutkan (sentuh juga bisa,
 * atau ↑/↓ di keyboard), ganti judul langsung di barisnya, hapus, dan tambah bab kosong. Tiap perubahan langsung
 * tersimpan (`PUT /api/materials/[id]/chapters`), berurutan satu per satu.
 * Progres "x/n selesai" hanya menghitung bab yang berisi (`words` ≥ MIN_READ_WORDS); bab kosong/pendek tidak dicentang.
 */
export function ChapterList({ id, titles, words, read }: { id: string; titles: string[]; words: number[]; read: number[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [adding, setAdding] = useState(false);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };

  // Urutan bab di server (kunci per nomor bab) → dasar `from` saat menyimpan
  const server = useRef<Item[]>([]);
  const latest = useRef<Item[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const listRef = useRef<HTMLOListElement>(null);
  const geo = useRef<{ startY: number; tops: number[]; heights: number[] } | null>(null);
  const nonce = useRef(0);

  const readSet = new Set(read);
  const counted = titles.map((_, i) => i).filter((i) => (words[i] ?? 0) >= MIN_READ_WORDS);
  const done = counted.filter((i) => readSet.has(i)).length;
  const next = counted.find((i) => !readSet.has(i)) ?? -1;

  function start() {
    const list = titles.map((title, i) => ({ key: `c${nonce.current}-${i}`, title }));
    nonce.current++;
    server.current = latest.current = list;
    setItems(list);
    setError("");
    setEditing(true);
  }

  /** Terapkan perubahan di layar lalu simpan (antre di belakang simpanan sebelumnya). */
  function commit(list: Item[]) {
    latest.current = list;
    setItems(list);
    queue.current = queue.current.then(async () => {
      const now = latest.current;
      const before = server.current;
      if (now.length === before.length && now.every((it, i) => it.key === before[i].key && it.title === before[i].title)) return;
      setSaving(true);
      setError("");
      try {
        await api(`/api/materials/${id}/chapters`, {
          method: "PUT",
          json: {
            chapters: now.map((it) => {
              const from = before.findIndex((b) => b.key === it.key);
              return { from: from < 0 ? null : from, title: it.title };
            }),
          },
        });
        server.current = now;
        router.refresh();
      } catch (err) {
        setError((err as Error).message);
        latest.current = before;
        setItems(before);
      } finally {
        setSaving(false);
      }
    });
    return queue.current;
  }

  async function finish() {
    await queue.current;
    setEditing(false);
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const list = [...items];
    const [it] = list.splice(from, 1);
    list.splice(to, 0, it);
    commit(list);
  }

  // ---------- Seret untuk mengurutkan (pointer: mouse & sentuh) ----------
  function dragStart(e: React.PointerEvent<HTMLButtonElement>, index: number) {
    if (e.button !== 0 || !listRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rects = [...listRef.current.children].map((el) => el.getBoundingClientRect());
    const gap = rects.length > 1 ? rects[1].top - rects[0].bottom : 12;
    geo.current = { startY: e.clientY + scrollY, tops: rects.map((r) => r.top + scrollY), heights: rects.map((r) => r.height) };
    setDrag({ key: items[index].key, from: index, to: index, dy: 0, shift: rects[index].height + gap });
  }

  function dragMove(e: React.PointerEvent) {
    const g = geo.current;
    const drag = dragRef.current;
    if (!drag || !g) return;
    // Gulir otomatis saat menyeret ke tepi layar
    if (e.clientY < 80) scrollBy(0, -12);
    else if (e.clientY > innerHeight - 80) scrollBy(0, 12);
    const dy = e.clientY + scrollY - g.startY;
    const center = g.tops[drag.from] + g.heights[drag.from] / 2 + dy;
    let to = 0;
    g.tops.forEach((top, j) => j !== drag.from && top + g.heights[j] / 2 < center && to++);
    setDrag({ ...drag, dy, to });
  }

  function dragEnd() {
    const drag = dragRef.current;
    if (!drag) return;
    geo.current = null;
    setDrag(null);
    move(drag.from, drag.to);
  }

  function offset(i: number) {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    if (drag.from < drag.to && i > drag.from && i <= drag.to) return -drag.shift;
    if (drag.to < drag.from && i >= drag.to && i < drag.from) return drag.shift;
    return 0;
  }

  return (
    <section className="fade-up mt-7 sm:mt-9" style={{ animationDelay: "100ms" }} aria-labelledby="bab-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="bab-title" className="flex items-center gap-2 text-xl font-bold">
          <BabIcon className="size-[22px] text-primary" /> Bab
        </h2>
        {editing ? (
          <div className="no-print flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="btn-3d-line inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-sm font-bold text-ink transition-colors hover:border-primary/50 pointer-coarse:h-[44px]"
            >
              <Plus className="size-4" strokeWidth={2.5} /> Tambah bab
            </button>
            <button
              type="button"
              onClick={finish}
              className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold text-ink transition-colors hover:bg-raised pointer-coarse:h-[44px]"
            >
              <Check className={cn("size-4", saving && "animate-pulse")} strokeWidth={2.5} /> {saving ? "Menyimpan…" : "Selesai"}
            </button>
          </div>
        ) : (
          titles.length > 0 && (
            <div className="flex items-center gap-2.5 text-sm text-muted">
              {counted.length > 0 &&
                (done === counted.length ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                    <CircleCheck className="size-4" strokeWidth={2.2} /> Semua selesai
                  </span>
                ) : (
                  <span title={counted.length < titles.length ? "Bab kosong atau sangat pendek tidak dihitung" : undefined}>
                    <b className="text-ink">{done}</b>/{counted.length} selesai
                  </span>
                ))}
              <button
                type="button"
                onClick={start}
                className="no-print -mr-2 inline-flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold text-ink transition-colors hover:bg-raised pointer-coarse:h-[44px]"
              >
                <Pencil className="size-4" strokeWidth={1.8} /> Ubah
              </button>
            </div>
          )
        )}
      </div>

      {error && <div className="mb-3"><ErrorText>{error}</ErrorText></div>}

      {titles.length === 0 && !editing ? (
        <p className="rounded-3xl border-2 border-dashed border-line p-8 text-center text-sm text-muted">Ringkasan materi ini kosong.</p>
      ) : editing ? (
        <ol ref={listRef} className="space-y-3">
          {items.map((it, i) => {
            const dragged = drag?.key === it.key;
            return (
              <li
                key={it.key}
                style={{ transform: drag ? `translateY(${offset(i)}px)` : undefined }}
                className={cn(
                  row,
                  "relative pr-1.5 sm:pr-2",
                  drag && !dragged && "transition-transform duration-150",
                  dragged && "z-10 border-primary shadow-[0_8px_24px_-8px_rgb(0_0_0/0.35)]",
                )}
              >
                <button
                  type="button"
                  onPointerDown={(e) => dragStart(e, i)}
                  onPointerMove={dragMove}
                  onPointerUp={dragEnd}
                  onPointerCancel={dragEnd}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      move(i, i + (e.key === "ArrowUp" ? -1 : 1));
                    }
                  }}
                  aria-label={`Pindahkan bab ${i + 1}: seret, atau tekan panah atas/bawah`}
                  title="Seret untuk memindahkan"
                  className={cn(
                    "-ml-1 grid h-10 w-8 shrink-0 touch-none place-items-center rounded-xl text-muted transition-colors hover:text-ink pointer-coarse:h-[44px]",
                    dragged ? "cursor-grabbing text-ink" : "cursor-grab",
                  )}
                >
                  <Ellipsis className="size-5" strokeWidth={1.8} />
                </button>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-bold text-muted sm:size-10">{i + 1}</span>
                <TitleInput
                  key={`${it.key}:${it.title}`}
                  title={it.title}
                  label={`Judul bab ${i + 1}`}
                  onSave={(title) => commit(items.map((x) => (x.key === it.key ? { ...x, title } : x)))}
                />
                {items.length > 1 && (
                  <button type="button" onClick={() => setDeleting(it)} aria-label={`Hapus bab ${it.title}`} title="Hapus bab" className={cn(iconBtn, "hover:text-danger")}>
                    <Trash2 className="size-5" strokeWidth={1.6} />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <ol className="stagger space-y-3">
          {titles.map((title, i) => {
            const empty = !words[i];
            const isDone = readSet.has(i) && counted.includes(i);
            return (
              <li key={`${i}:${title}`}>
                <Link href={`/materi/${id}/bab/${i + 1}`} className={cn(row, "lift group")}>
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold sm:size-10",
                      isDone ? "bg-success-soft text-success" : "bg-raised text-muted",
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 font-semibold leading-snug [overflow-wrap:anywhere] group-hover:text-primary">{title}</span>
                  {isDone ? (
                    <CircleCheck className="size-6 shrink-0 fill-success text-card" aria-label="Sudah dibaca" />
                  ) : i === next ? (
                    <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">{done ? "Lanjut" : "Mulai"}</span>
                  ) : empty ? (
                    <span className="shrink-0 rounded-full bg-raised px-2.5 py-1 text-xs font-semibold text-muted">Kosong</span>
                  ) : (
                    <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Hapus bab ini?"
        message={<>Bab <b className="text-ink">{deleting?.title}</b> beserta catatannya akan dihapus permanen.</>}
        onConfirm={async () => {
          if (deleting) await commit(items.filter((x) => x.key !== deleting.key));
          setDeleting(null);
        }}
        onClose={() => setDeleting(null)}
      />
      {adding && (
        <AddChapterDialog
          onClose={() => setAdding(false)}
          onAdd={async (title) => {
            await commit([...items, { key: `n${nonce.current++}`, title }]);
            setAdding(false);
          }}
        />
      )}
    </section>
  );
}

/** Judul bab yang bisa langsung diketik; tersimpan saat keluar dari kolom atau menekan Enter (Esc = batal). */
function TitleInput({ title, label, onSave }: { title: string; label: string; onSave: (title: string) => void }) {
  const [value, setValue] = useState(title);
  function save() {
    const next = value.replace(/\s+/g, " ").trim();
    if (!next) setValue(title);
    else if (next !== title) onSave(next);
  }
  return (
    <input
      autoComplete="off"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setValue(title);
          requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
        }
      }}
      aria-label={label}
      maxLength={150}
      className="-mx-2 min-w-0 flex-1 rounded-xl bg-transparent px-2 py-1.5 text-[16px] font-semibold text-ink outline-none transition-colors hover:bg-raised focus:bg-paper/60 focus:ring-2 focus:ring-primary/30 sm:text-base"
    />
  );
}

function AddChapterDialog({ onAdd, onClose }: { onAdd: (title: string) => Promise<void>; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <Modal
      title="Tambah Bab"
      description="Bab baru ditaruh paling akhir dan masih kosong. Tulis catatannya sendiri setelah dibuka."
      onClose={onClose}
      locked={saving}
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        await onAdd(title.replace(/\s+/g, " ").trim());
        setSaving(false);
      }}
    >
      <div className="mt-5">
        <Label htmlFor="new-chapter">Judul bab</Label>
        <Input id="new-chapter" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="Contoh: Latihan soal" autoFocus required />
      </div>
      <ModalActions onCancel={onClose} disabled={saving}>
        <Button type="submit" size="lg" loading={saving} disabled={!title.trim()}>Tambah</Button>
      </ModalActions>
    </Modal>
  );
}
