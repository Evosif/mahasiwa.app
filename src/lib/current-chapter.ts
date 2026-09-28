"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Bab yang sedang dibuka, supaya sidebar bisa menampilkan judulnya di bawah menu "Bab" (seperti pelajarin.ai).
 * Diisi oleh halaman bab lewat `useMarkCurrentChapter`, dikosongkan lagi saat halaman ditinggalkan.
 */
type Current = { href: string; title: string } | null;

let current: Current = null;
const listeners = new Set<() => void>();

function set(next: Current) {
  current = next;
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useCurrentChapter() {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

export function useMarkCurrentChapter(href: string, title: string) {
  useEffect(() => {
    set({ href, title });
    return () => {
      if (current?.href === href) set(null);
    };
  }, [href, title]);
}
