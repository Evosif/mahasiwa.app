"use client";

import { useRef, useState } from "react";
import type { Msg } from "@/components/ChatBox";
import { api } from "@/lib/fetcher";

export type BaseThread = { id: string; title: string };

/**
 * State & aksi percakapan yang dipakai bersama halaman Chat materi (`TutorChat`) dan panel Chat AI bab
 * (`ChapterChat`): daftar thread, thread aktif, muat pesan, judul otomatis dari AI, dan hapus thread.
 */
export function useChatThreads<T extends BaseThread>({
  initial,
  makeThread,
  onSentToActive,
}: {
  initial: T[];
  /** Bentuk item thread baru dari ID dan pesan pertamanya. */
  makeThread: (id: string, firstMessage: string) => T;
  /** Perbarui item thread saat pesan dikirim ke percakapan yang sudah ada (mis. jumlah pesan & waktu). */
  onSentToActive?: (thread: T, message: string) => T;
}) {
  const [threads, setThreads] = useState(initial);
  const [active, setActive] = useState(""); // "" = percakapan baru
  const [messages, setMessages] = useState<Msg[]>([]);
  const [boxKey, setBoxKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const firstMessage = useRef("");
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
    if (!onSentToActive) return;
    setThreads((list) => {
      const hit = list.find((t) => t.id === active);
      return hit ? [onSentToActive(hit, message), ...list.filter((t) => t.id !== active)] : list;
    });
  }

  function onThreadCreated(newId: string) {
    untitled.current = newId;
    setThreads((list) => [makeThread(newId, firstMessage.current), ...list]);
    setActive(newId);
  }

  // Judul buatan AI tersimpan bersamaan dengan jawaban pertama
  async function loadTitle(threadId: string) {
    if (threadId !== untitled.current) return;
    untitled.current = "";
    const data = await api<{ title: string }>(`/api/chat/${threadId}`).catch(() => null);
    if (data?.title) setThreads((list) => list.map((t) => (t.id === threadId ? { ...t, title: data.title } : t)));
  }

  async function remove(threadId: string) {
    await api(`/api/chat/${threadId}`, { method: "DELETE" });
    setThreads((list) => list.filter((t) => t.id !== threadId));
    if (active === threadId) {
      setActive("");
      setMessages([]);
      setBoxKey((k) => k + 1);
    }
  }

  return { threads, active, messages, boxKey, loading, error, pick, onSent, onThreadCreated, loadTitle, remove };
}
