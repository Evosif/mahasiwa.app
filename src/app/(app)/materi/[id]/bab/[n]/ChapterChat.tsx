"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Loader2, MessageCircle, X } from "lucide-react";
import { ChatBox, type Msg } from "@/components/ChatBox";
import { Dropdown } from "@/components/Dropdown";
import { BabIcon, ChatIcon } from "@/components/NoteIcons";
import { ErrorText } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { ASK_AI, OPEN_CHAT, insertIntoNote } from "@/lib/note-events";
import { cn } from "@/lib/utils";

// Mulai tertutup di setiap bab supaya tombol Chat AI selalu mudah ditemukan.
const XL = "(min-width: 1280px)";
function subscribeViewport(fn: () => void) {
  const media = window.matchMedia(XL);
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
}
const readViewport = () => window.matchMedia(XL).matches ? "desktop" : "mobile";
const serverViewport = () => "server";

type Thread = { id: string; title: string };

/** Tombol Chat AI mengambang + panel tentang catatan (semua bab / bab ini). */
export function ChapterChat({ id, index, threads: initialThreads }: { id: string; index: number; threads: Thread[] }) {
  const viewport = useSyncExternalStore(subscribeViewport, readViewport, serverViewport);
  const [open, setOpen] = useState(false);
  const docked = open && viewport === "desktop";
  const overlay = open && viewport === "mobile";
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [threads, setThreads] = useState(initialThreads);
  const [threadId, setThreadId] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [boxKey, setBoxKey] = useState(0);
  const [scope, setScope] = useState<"bab" | "semua">("bab");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const firstMessage = useRef("");
  const untitled = useRef("");
  const [ask, setAsk] = useState<{ text: string; id: number } | null>(null);

  // "Tanya AI" dari teks yang diseleksi di catatan: buka panel (konteks bab ini) lalu kirim pertanyaannya
  useEffect(() => {
    const onAsk = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (!text) return;
      setScope("bab");
      setOpen(true);
      setAsk({ text, id: Date.now() });
    };
    const onOpen = () => setOpen(true);
    window.addEventListener(ASK_AI, onAsk);
    window.addEventListener(OPEN_CHAT, onOpen);
    return () => {
      window.removeEventListener(ASK_AI, onAsk);
      window.removeEventListener(OPEN_CHAT, onOpen);
    };
  }, []);

  // Tetap responsif saat ukuran layar berubah; Escape mengembalikan fokus ke tombol.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    if (overlay) document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const returnFocus = trigger.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      if (overlay) document.body.style.overflow = overflow;
      returnFocus?.focus();
    };
  }, [open, overlay]);

  async function pickThread(next: string) {
    if (next === threadId) return;
    setThreadId(next);
    setError("");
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

  // Judul buatan AI tersimpan bersamaan dengan jawaban pertama
  async function loadTitle(threadId: string) {
    if (threadId !== untitled.current) return;
    untitled.current = "";
    const data = await api<{ title: string }>(`/api/chat/${threadId}`).catch(() => null);
    if (data?.title) setThreads((list) => list.map((t) => (t.id === threadId ? { ...t, title: data.title } : t)));
  }

  const control = "h-10 rounded-full border-2 border-line bg-card pl-9 pr-3 text-sm font-medium pointer-coarse:h-[44px]";

  if (viewport === "server") return null;

  // Portal menjaga tombol dan panel menempel pada viewport, di luar pembungkus halaman.
  return createPortal(
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buka Chat AI"
        aria-controls="chapter-chat-panel"
        aria-expanded={open}
        className={cn(
          "chapter-chat-trigger btn-3d no-print fixed bottom-5 right-4 z-30 min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-on-primary sm:right-6 lg:bottom-6",
          open ? "hidden" : "inline-flex",
        )}
      >
        <ChatIcon className="size-[18px]" />
        <span>Chat AI</span>
      </button>

      {overlay && <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)} aria-hidden />}
      <aside
        id="chapter-chat-panel"
        aria-label="Tanya AI tentang catatanmu"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "no-print fixed inset-y-0 right-0 flex-col bg-card",
          open ? "flex" : "hidden",
          docked ? "chat-dock z-30 w-[400px] border-l border-line 2xl:w-[460px]" : "z-50 w-full shadow-2xl sm:w-[420px]",
        )}
      >
        <div className="flex items-center gap-2 p-3">
          <div className="relative min-w-0 flex-1">
            <MessageCircle className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
            <Dropdown
              aria-label="Pilih percakapan"
              value={threadId}
              onChange={pickThread}
              options={[{ value: "", label: "Percakapan Baru" }, ...threads.map((t) => ({ value: t.id, label: t.title || "Percakapan" }))]}
              className={control}
            />
          </div>
          <div className="relative w-[132px] shrink-0">
            <BabIcon className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
            <Dropdown
              aria-label="Konteks pertanyaan"
              value={scope}
              onChange={setScope}
              options={[
                { value: "bab", label: "Bab ini" },
                { value: "semua", label: "Semua bab" },
              ]}
              className={control}
            />
          </div>
          <button ref={closeButton} type="button" onClick={() => setOpen(false)} aria-label="Tutup panel" className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink pointer-coarse:size-[44px]">
            <X className="size-5" />
          </button>
        </div>
        {error && <div className="px-3"><ErrorText>{error}</ErrorText></div>}
        {loading ? (
          <div className="grid flex-1 place-items-center text-muted"><Loader2 className="size-6 animate-spin" /></div>
        ) : (
          <ChatBox
            key={boxKey}
            variant="panel"
            kind="tutor"
            materialId={id}
            threadId={threadId || undefined}
            initialMessages={messages}
            extraBody={{ chapter: scope === "bab" ? index : undefined }}
            onSent={(message) => {
              firstMessage.current = message;
            }}
            onThreadCreated={(newId) => {
              untitled.current = newId;
              setThreads((t) => [{ id: newId, title: firstMessage.current.split("\n")[0].slice(0, 80) }, ...t]);
              setThreadId(newId);
            }}
            onReplied={loadTitle}
            ask={ask}
            onAskHandled={() => setAsk(null)}
            onAppend={insertIntoNote}
            emptyTitle="Tanya AI tentang catatanmu"
            placeholder="Tanya tentang catatanmu…"
            suggestions={["Jelaskan bab ini dengan bahasa sederhana", "Apa poin terpenting di sini?", "Buat 3 soal latihan dari bab ini"]}
            className="flex-1"
          />
        )}
      </aside>
    </>,
    document.getElementById("app-overlays") ?? document.body,
  );
}
