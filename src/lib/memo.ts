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
  const entry: Entry = { at: 0, value: Promise.resolve() };
  const value = fn().catch((err) => {
    if (store.get(key) === entry) store.delete(key);
    throw err;
  });
  entry.at = Date.now();
  entry.value = value;
  store.set(key, entry);
  // Buang setelah kedaluwarsa: hasil besar (mis. isi PPTX yang dibuka di halaman Dokumen) tidak boleh menumpuk di memori
  // server selamanya. `unref` supaya timer ini tidak menahan proses tetap hidup.
  const timer = setTimeout(() => {
    if (store.get(key) === entry) store.delete(key);
  }, ttlMs);
  (timer as { unref?: () => void }).unref?.();
  return value;
}

/** Buang hasil cache (mis. setelah data sumbernya diubah admin). */
export const forget = (key: string) => store.delete(key);
