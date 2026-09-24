"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, SendHorizontal, User } from "lucide-react";
import { Markdown } from "./Markdown";
import { Button, ErrorText, Textarea } from "./ui";
import { cn } from "@/lib/utils";

export type Msg = { role: "user" | "assistant"; content: string };

type Props = {
  kind: "tutor" | "tugas";
  threadId?: string;
  materialId?: string;
  initialMessages?: Msg[];
  suggestions?: string[];
  placeholder?: string;
  /** Field tambahan saat membuat thread baru (mis. problem/mode untuk tugas). */
  extraBody?: Record<string, unknown>;
  onThreadCreated?: (id: string) => void;
  /** Prefix URL; saat thread baru dibuat, URL diganti ke prefix+id tanpa reload. */
  threadUrlPrefix?: string;
  className?: string;
};

export function ChatBox({
  kind, threadId: initialThreadId, materialId, initialMessages = [], suggestions = [], placeholder, extraBody,
  onThreadCreated, threadUrlPrefix, className,
}: Props) {
  const [messages, setMessages] = useState<Msg[]>(initialMessages);
  const [threadId, setThreadId] = useState(initialThreadId);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError("");
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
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
      if (newId && newId !== threadId) {
        setThreadId(newId);
        onThreadCreated?.(newId);
        if (threadUrlPrefix) window.history.replaceState(null, "", threadUrlPrefix + newId);
      }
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
    } catch (err) {
      setError((err as Error).message);
      setMessages((m) => m.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("flex flex-col rounded-2xl border bg-card", className)}>
      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
        {messages.length === 0 && (
          <div className="py-8 text-center">
            <Bot className="mx-auto size-10 text-primary" />
            <p className="mt-2 font-semibold">{kind === "tutor" ? "Tanya apa saja ke AI Tutor" : "Mulai diskusi tugasmu"}</p>
            {suggestions.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border px-3 py-1.5 text-sm hover:border-primary/50 hover:text-primary">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
            <div
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full",
                m.role === "user" ? "bg-line" : "bg-primary text-on-primary",
              )}
            >
              {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
            </div>
            <div
              className={cn(
                "min-w-0 max-w-[85%] rounded-2xl px-4 py-3",
                m.role === "user" ? "bg-primary text-on-primary" : "bg-paper",
              )}
            >
              {m.role === "user" ? (
                <p className="whitespace-pre-wrap text-sm">{m.content}</p>
              ) : m.content ? (
                <Markdown className="prose-sm">{m.content}</Markdown>
              ) : (
                <span className="inline-flex gap-1">
                  <span className="size-2 animate-bounce rounded-full bg-primary" />
                  <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                  <span className="size-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                </span>
              )}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t p-3"
      >
        <ErrorText>{error}</ErrorText>
        <div className="mt-1 flex items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            className="max-h-40 min-h-11 resize-none"
            placeholder={placeholder ?? "Tulis pertanyaan… (Enter untuk kirim, Shift+Enter baris baru)"}
          />
          <Button type="submit" loading={busy} className="h-11" aria-label="Kirim">
            {!busy && <SendHorizontal className="size-4" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
