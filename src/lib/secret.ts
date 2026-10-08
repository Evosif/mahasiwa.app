// Dipakai src/proxy.ts dan src/lib/auth.ts, jadi tanpa "server-only" agar bisa diimpor proxy.

/** Cookie berisi JWT sesi login. */
export const SESSION_COOKIE = "mhs_session";

let cached: Uint8Array | null = null;

/**
 * Kunci penanda sesi (JWT) & token penampil Office. WAJIB diisi minimal 32 karakter di SEMUA
 * lingkungan: tanpa kunci yang dirahasiakan, siapa pun bisa memalsukan cookie sesi untuk
 * pengguna mana pun (lihat src/lib/secret.test.ts). `npm run dev` membuatnya otomatis di
 * .env.local bila belum ada (scripts/dev.mjs); produksi mengisinya sendiri.
 */
export function authSecret() {
  if (cached) return cached;
  const value = process.env.AUTH_SECRET?.trim();
  if (value && value.length >= 32) return (cached = new TextEncoder().encode(value));
  throw new Error(
    "AUTH_SECRET wajib diisi minimal 32 karakter (lihat .env.example). Jalankan `npm run dev` lagi — skripnya membuat kunci otomatis bila belum ada.",
  );
}
