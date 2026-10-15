"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ArrowUp, Check, Loader2, Plus, User } from "lucide-react";
import { Markdown } from "./Markdown";
import { Mascot, MascotFace } from "./Mascot";
import { ErrorText } from "./ui";
import { cn } from "@/lib/utils";

export type Msg = { role: "user" | "assistant"; content: string };

type Props = {
  kind: "tutor";
  threadId?: string;
  materialId?: string;
  initialMessages?: Msg[];
  suggestions?: string[];
  placeholder?: string;
  /** Field tambahan yang ikut dikirim tiap pesan (mis. `chapter` untuk tutor). */
  extraBody?: Record<string, unknown>;
  onThreadCreated?: (id: string) => void;
  /** Dipanggil setiap pengguna mengirim pesan (mis. untuk memperbarui jumlah pesan di daftar percakapan). */
  onSent?: (message: string) => void;
  /** Dipanggil setelah jawaban AI selesai (mis. untuk mengambil judul percakapan buatan AI). */
  onReplied?: (threadId: string) => void;
  /** Prefix URL; saat thread baru dibuat, URL diganti ke prefix+id tanpa reload. */
  threadUrlPrefix?: string;
  className?: string;
  /**
   * "card": dalam kartu.
   * "panel": tanpa bingkai, seperti pelajarin.ai — saat kosong judul + kolom tanya di tengah (halaman Chat & panel Tanya AI).
   */
  variant?: "card" | "panel";
  /** Judul saat percakapan masih kosong. */
  emptyTitle?: string;
  /** Pertanyaan yang langsung dikirim sekali saat dibuka (mis. "Masih bingung? Tanya AI" dari pembahasan kuis). */
  initialQuestion?: string;
  /** Pertanyaan dari luar saat ChatBox sudah terbuka (mis. "Tanya AI" dari teks yang diseleksi); `onAskHandled` dipanggil setelah dikirim. */
  ask?: { text: string; id: number } | null;
  onAskHandled?: () => void;
  /** Bila ada, tiap jawaban AI punya tombol "Tambahkan ke catatan". */
  onAppend?: (markdown: string) => void;
};

const COARSE = "(pointer: coarse)";

export function ChatBox({
  kind, threadId: initialThreadId, materialId, initialMessages = [], suggestions = [], placeholder, extraBody,
  onThreadCreated, onSent, onReplied, threadUrlPrefix, className, variant = "card", emptyTitle, initialQuestion, ask, onAskHandled, onAppend,
}: Props) {
  const [appended, setAppended] = useState<Set<number>>(() => new Set());
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [threadId, setThreadId] = useState(initialThreadId);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const followLatestRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const empty = messages.length === 0;

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller && followLatestRef.current) scroller.scrollTop = scroller.scrollHeight;
  }, [messages]);

  // Kolom tanya pindah dari tengah ke bawah setelah pesan pertama: fokuskan lagi (kecuali di layar sentuh)
  useEffect(() => {
    if (variant === "panel" && !empty && !window.matchMedia(COARSE).matches) inputRef.current?.focus();
  }, [variant, empty]);

  // Kirim pertanyaan awal sekali (ref menjaga agar tidak terkirim dua kali saat efek dijalankan ulang)
  const asked = useRef(false);
  const askInitial = useEffectEvent(() => {
    if (initialQuestion && !asked.current && messages.length === 0) {
      asked.current = true;
      send(initialQuestion);
    }
  });
  useEffect(() => askInitial(), [initialQuestion]);

  const askNow = useEffectEvent((text: string) => {
    send(text);
    onAskHandled?.();
  });
  useEffect(() => {
    if (ask) askNow(ask.text);
  }, [ask]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError("");
    setInput("");
    followLatestRef.current = true;
    if (inputRef.current) inputRef.current.style.height = "";
    setBusy(true);
    onSent?.(message);
    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
    let streaming = false;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, threadId, materialId, message, ...extraBody }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Gagal menghubungi AI");
      }
      const newId = res.headers.get("X-Thread-Id");
      const replyThread = newId ?? threadId;
      if (newId && newId !== threadId) {
        setThreadId(newId);
        onThreadCreated?.(newId);
        if (threadUrlPrefix) window.history.replaceState(null, "", threadUrlPrefix + newId);
      }
      streaming = true;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: copy[copy.length - 1].content + chunk };
          return copy;
        });
      }
      if (replyThread) onReplied?.(replyThread);
    } catch (err) {
      setError((err as Error).message);
      if (streaming) {
        setMessages((m) => (m[m.length - 1]?.content ? m : m.slice(0, -1)));
      } else {
        // Belum terkirim (mis. batas permintaan): pertanyaan kembali ke kolom supaya bisa dikirim ulang
        setMessages((m) => m.slice(0, -2));
        setInput((v) => v || message);
      }
    } finally {
      setBusy(false);
    }
  }

  const typing = (
    <span className="inline-flex gap-1 py-1.5">
      <span className="size-2 animate-bounce rounded-full bg-primary" />
      <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
      <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
    </span>
  );

  const composer = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(input);
      }}
      className="space-y-2"
    >
      <ErrorText>{error}</ErrorText>
      {/* Kolom ringkas yang membesar sendiri; tombol kirim di dalam kolom */}
      <div className="flex items-end gap-2 rounded-3xl border-2 border-line bg-card py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-primary/60">
        <textarea
          ref={inputRef}
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
          }}
          onKeyDown={(e) => {
            // Di HP/tablet Enter = baris baru (kirim lewat tombol); di laptop Enter = kirim
            if (e.key === "Enter" && !e.shiftKey && !window.matchMedia(COARSE).matches) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={1}
          aria-label="Pesan"
          className="max-h-40 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-[16px] leading-6 text-ink outline-none placeholder:text-muted sm:text-sm"
          placeholder={placeholder ?? "Tulis pertanyaan…"}
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Kirim"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-on-primary transition-opacity disabled:opacity-40 pointer-coarse:size-[44px]"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-[18px]" strokeWidth={2.5} />}
        </button>
      </div>
    </form>
  );

  const chips = suggestions.length > 0 && (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      {suggestions.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => send(s)}
          className="rounded-full border-2 border-line bg-card px-3.5 py-1.5 text-sm text-muted transition-colors hover:border-primary/50 hover:text-ink pointer-coarse:min-h-[44px]"
        >
          {s}
        </button>
      ))}
    </div>
  );

  if (variant === "panel") {
    const disclaimer = <p className="mt-2.5 text-center text-xs text-muted">AI bisa membuat kesalahan. Periksa info penting.</p>;
    return (
      <div className={cn("flex min-h-0 flex-col", className)}>
        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-5 sm:py-8">
            <div className="mascot-scope w-full max-w-3xl">
              <Mascot className="mx-auto mb-1 sm:mb-2" />
              <p className="text-center font-display text-[22px] font-bold leading-tight sm:text-[28px]">{emptyTitle ?? "Tanya AI"}</p>
              <div className="mt-5 sm:mt-6">{composer}</div>
              {disclaimer}
              {chips}
            </div>
          </div>
        ) : (
          <>
            <div
              ref={scrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                followLatestRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
              }}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-4 sm:py-6"
            >
              <div className="mx-auto max-w-3xl space-y-6">
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={i} className="flex justify-end">
                      <div className="min-w-0 max-w-[88%] rounded-3xl rounded-br-lg bg-primary-soft px-4 py-2.5 text-ink sm:max-w-[85%]">
                        <Markdown className="chat-markdown chat-markdown-user">{m.content}</Markdown>
                      </div>
                    </div>
                  ) : (
                    <div key={i} className="flex gap-3">
                      <MascotFace
                        className="mt-0.5 size-8 shrink-0"
                        live={i === messages.length - 1}
                        mood={busy && i === messages.length - 1 ? (m.content ? "talking" : "thinking") : undefined}
                      />
                      <div className="min-w-0 flex-1">
                        {m.content ? <Markdown className="chat-markdown">{m.content}</Markdown> : typing}
                        {onAppend && m.content && !(busy && i === messages.length - 1) && (
                          <button
                            type="button"
                            disabled={appended.has(i)}
                            onClick={() => {
                              onAppend(m.content);
                              setAppended((s) => new Set(s).add(i));
                            }}
                            className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-line px-3 text-xs font-semibold text-muted transition-colors hover:border-primary/50 hover:text-primary disabled:border-transparent disabled:text-success pointer-coarse:h-10"
                          >
                            {appended.has(i) ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                            {appended.has(i) ? "Ditambahkan ke catatan" : "Tambahkan ke catatan"}
                          </button>
                        )}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="shrink-0 border-t border-line px-3 pb-3 pt-2 sm:px-4">
              <div className="mx-auto max-w-3xl">
                {composer}
                {disclaimer}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex min-h-0 flex-col rounded-2xl border bg-card", className)}>
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          followLatestRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className={cn("flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-6", empty && "flex flex-col justify-center")}
      >
        {empty && (
          <div className="mascot-scope py-8 text-center">
            <Mascot className="mx-auto" />
            <p className="mt-2 font-semibold">{emptyTitle ?? "Tanya apa saja ke AI Tutor"}</p>
            {chips}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
            {m.role === "user" ? (
              <div className="grid size-8 shrink-0 place-items-center rounded-full bg-line">
                <User className="size-4" />
              </div>
            ) : (
              <MascotFace
                className="size-8 shrink-0"
                live={i === messages.length - 1}
                mood={busy && i === messages.length - 1 ? (m.content ? "talking" : "thinking") : undefined}
              />
            )}
            <div className={cn("min-w-0 max-w-[85%] rounded-2xl px-4 py-3", m.role === "user" ? "bg-primary-soft text-ink" : "bg-paper")}>
              {m.role === "user" ? (
                <Markdown className="chat-markdown chat-markdown-user prose-sm">{m.content}</Markdown>
              ) : m.content ? (
                <Markdown className="chat-markdown prose-sm">{m.content}</Markdown>
              ) : (
                typing
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t p-3">{composer}</div>
    </div>
  );
}
