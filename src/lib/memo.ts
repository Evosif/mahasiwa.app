import "server-only";

type Entry = { at: number; value: Promise<unknown> };
const g = globalThis as unknown as { _mhsMemo?: Map<string, Entry> };
const store = g._mhsMemo ?? (g._mhsMemo = new Map());

/**
 * Cache sederhana di memori server untuk hitungan berat yang boleh sedikit terlambat (mis. peringkat kampus).
 * Permintaan bersamaan berbagi satu Promise; hasil gagal tidak disimpan.
 */
export function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = fn().catch((err) => {
    store.delete(key);
    throw err;
  });
  store.set(key, { at: Date.now(), value });
  return value;
}

/** Buang hasil cache (mis. setelah data sumbernya diubah admin). */
export const forget = (key: string) => store.delete(key);
