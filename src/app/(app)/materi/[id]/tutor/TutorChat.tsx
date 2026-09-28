"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { ChatBox, type Msg } from "@/components/ChatBox";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Dropdown } from "@/components/Dropdown";
import { BabIcon } from "@/components/NoteIcons";
import { ErrorText } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

type Thread = { id: string; title: string; count: number; updatedAt: string };

const DAY = 86_400_000;
const control = "h-10 rounded-full border-2 border-line bg-card pl-9 pr-3 text-sm font-medium pointer-coarse:h-[44px]";

function groupLabel(iso: string, now: number) {
  const age = now - new Date(iso).getTime();
  return age < 7 * DAY ? "7 hari terakhir" : age < 30 * DAY ? "30 hari terakhir" : "Lebih lama";
}

/**
 * Halaman Chat materi seperti pelajarin.ai: kolom riwayat percakapan di kiri (+ Chat Baru),
 * area tanya di kanan dengan pilihan konteks "Semua bab" / satu bab.
 */
export function TutorChat({
  id,
  chapters,
  threads: initial,
  initialQuestion,
}: {
  id: string;
  chapters: string[];
  threads: Thread[];
  /** Dari `?tanya=` (tombol "Masih bingung? Tanya AI"): dikirim otomatis di percakapan baru. */
  initialQuestion?: string;
}) {
  const [now] = useState(() => Date.now());
  const [threads, setThreads] = useState(initial);
  const [active, setActive] = useState(""); // "" = percakapan baru
  const [messages, setMessages] = useState<Msg[]>([]);
  const [boxKey, setBoxKey] = useState(0);
  const [scope, setScope] = useState("semua");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Thread | null>(null);
  const firstMessage = useRef("");
  useEffect(() => {
    if (initialQuestion) window.history.replaceState(null, "", window.location.pathname);
  }, [initialQuestion]);
  const untitled = useRef("");

  async function pick(next: string) {
    if (next === active || loading) return;
    setError("");
    setActive(next);
    if (!next) {
      setMessages([]);
      setBoxKey((k) => k + 1);
      return;
    }
    setLoading(true);
    try {
      const data = await api<{ messages: Msg[] }>(`/api/chat/${next}`);
      setMessages(data.messages);
      setBoxKey((k) => k + 1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function onSent(message: string) {
    if (!active) {
      firstMessage.current = message;
      return;
    }
    const stamp = new Date().toISOString();
    setThreads((list) => {
      const hit = list.find((t) => t.id === active);
      return hit ? [{ ...hit, count: hit.count + 2, updatedAt: stamp }, ...list.filter((t) => t.id !== active)] : list;
    });
  }

  function onThreadCreated(newId: string) {
    untitled.current = newId;
    setThreads((list) => [{ id: newId, title: firstMessage.current.split("\n")[0].slice(0, 80), count: 2, updatedAt: new Date().toISOString() }, ...list]);
    setActive(newId);
  }

  // Judul buatan AI tersimpan bersamaan dengan jawaban pertama
  async function loadTitle(threadId: string) {
    if (threadId !== untitled.current) return;
    untitled.current = "";
    const data = await api<{ title: string }>(`/api/chat/${threadId}`).catch(() => null);
    if (data?.title) setThreads((list) => list.map((t) => (t.id === threadId ? { ...t, title: data.title } : t)));
  }

  async function remove(t: Thread) {
    await api(`/api/chat/${t.id}`, { method: "DELETE" });
    setThreads((list) => list.filter((x) => x.id !== t.id));
    setDeleting(null);
    if (active === t.id) {
      setActive("");
      setMessages([]);
      setBoxKey((k) => k + 1);
    }
  }

  // Riwayat dikelompokkan per waktu; percakapan baru yang belum dikirim tampil paling atas
  const items: (Thread & { draft?: boolean })[] = active ? threads : [{ id: "", title: "Percakapan Baru", count: 0, updatedAt: new Date(now).toISOString(), draft: true }, ...threads];
  const groups: { label: string; items: typeof items }[] = [];
  for (const t of items) {
    const label = t.draft ? "7 hari terakhir" : groupLabel(t.updatedAt, now);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(t);
    else groups.push({ label, items: [t] });
  }

  const chapter = scope === "semua" ? undefined : Number(scope);
  const scopePicker = (
    <div className="relative min-w-0 flex-1 xl:w-[220px] xl:flex-none">
      <BabIcon className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
      <Dropdown
        aria-label="Konteks pertanyaan"
        value={scope}
        onChange={setScope}
        options={[{ value: "semua", label: "Semua bab" }, ...chapters.map((c, i) => ({ value: String(i), label: `Bab ${i + 1}: ${c}` }))]}
        className={control}
      />
    </div>
  );

  return (
    <div className="chat-page flex">
      {/* Kolom riwayat hanya saat area chat masih cukup lebar. */}
      <aside className="hidden w-[280px] shrink-0 flex-col border-r-2 border-line xl:flex">
        <div className="p-3">
          <button
            type="button"
            onClick={() => pick("")}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line font-semibold text-ink transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Plus className="size-[18px]" /> Chat Baru
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="px-2 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{g.label}</p>
              <ul className="space-y-1">
                {g.items.map((t) => {
                  const on = t.id === active;
                  return (
                    <li key={t.id || "draft"} className={cn("group relative rounded-2xl transition-colors", on ? "bg-primary text-on-primary" : "hover:bg-raised")}>
                      <button type="button" onClick={() => pick(t.id)} className="w-full rounded-2xl py-2.5 pl-4 pr-11 text-left">
                        <span className="block truncate text-[15px] font-semibold">{t.title || "Percakapan"}</span>
                        <span className={cn("text-xs", on ? "text-on-primary/85" : "text-muted")}>{t.count} pesan</span>
                      </button>
                      {!t.draft && (
                        <button
                          type="button"
                          onClick={() => setDeleting(t)}
                          aria-label={`Hapus percakapan ${t.title}`}
                          className={cn(
                            "absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100",
                            on ? "hover:bg-white/20" : "text-muted hover:text-danger",
                          )}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </aside>

      {/* Area tanya */}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-col gap-2 border-b border-line px-4 py-3">
          {/* Di HP, baris pertama memberi ruang untuk tombol menu aplikasi. */}
          <div className="flex min-w-0 items-center gap-2 pl-14 lg:pl-0 xl:hidden">
            <div className="min-w-0 flex-1">
              <Dropdown
                aria-label="Pilih percakapan"
                value={active}
                onChange={pick}
                options={[{ value: "", label: "Percakapan Baru" }, ...threads.map((t) => ({ value: t.id, label: t.title || "Percakapan" }))]}
                className="h-10 rounded-full border-2 border-line bg-card px-3.5 text-sm font-medium pointer-coarse:h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={() => pick("")}
              aria-label="Chat baru"
              className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-dashed border-line text-ink pointer-coarse:size-[44px]"
            >
              <Plus className="size-[18px]" />
            </button>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {scopePicker}
            {active && (
              <button
                type="button"
                onClick={() => setDeleting(threads.find((t) => t.id === active) ?? null)}
                aria-label="Hapus percakapan aktif"
                className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-danger xl:hidden pointer-coarse:size-[44px]"
              >
                <Trash2 className="size-[18px]" />
              </button>
            )}
          </div>
        </div>
        {error && <div className="mx-auto w-full max-w-3xl px-4"><ErrorText>{error}</ErrorText></div>}
        {loading ? (
          <div className="grid flex-1 place-items-center text-muted"><Loader2 className="size-6 animate-spin" /></div>
        ) : (
          <ChatBox
            key={boxKey}
            variant="panel"
            kind="tutor"
            materialId={id}
            threadId={active || undefined}
            initialMessages={messages}
            extraBody={{ chapter }}
            onSent={onSent}
            onThreadCreated={onThreadCreated}
            onReplied={loadTitle}
            emptyTitle="Tanya AI tentang catatanmu"
            initialQuestion={boxKey === 0 && !active ? initialQuestion : undefined}
            placeholder={chapter === undefined ? "Tanya apa saja tentang materi ini…" : `Tanya tentang Bab ${chapter + 1}…`}
            suggestions={
              chapter === undefined
                ? ["Jelaskan inti materi ini dengan bahasa sederhana", "Apa yang paling sering keluar di ujian?", "Buat 5 soal latihan dari materi ini"]
                : ["Jelaskan bab ini dengan bahasa sederhana", "Apa poin terpenting bab ini?", "Buat 3 soal latihan dari bab ini"]
            }
            className="flex-1"
          />
        )}
      </section>

      <ConfirmDialog
        open={!!deleting}
        title="Hapus percakapan ini?"
        message={<>Percakapan <b className="text-ink">{deleting?.title || "ini"}</b> akan dihapus permanen.</>}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
