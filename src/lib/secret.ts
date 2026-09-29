// Dipakai src/proxy.ts dan src/lib/auth.ts, jadi tanpa "server-only" agar bisa diimpor proxy.

/** Cookie berisi JWT sesi login. */
export const SESSION_COOKIE = "mhs_session";

let cached: Uint8Array | null = null;

/**
 * Kunci penanda sesi (JWT). Di produksi WAJIB diisi (minimal 32 karakter): tanpa ini siapa pun
 * bisa memalsukan sesi. Nilai cadangan hanya berlaku untuk pengembangan lokal.
 */
export function authSecret() {
  if (cached) return cached;
  const value = process.env.AUTH_SECRET?.trim();
  if (!value || value.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET wajib diisi minimal 32 karakter di produksi");
    return (cached = new TextEncoder().encode(value || "dev-secret-change-me"));
  }
  return (cached = new TextEncoder().encode(value));
}
