/**
 * Galat yang pesannya aman ditampilkan ke pengguna. Galat lain (AI, database, pustaka) hanya masuk log server,
 * karena pesannya bisa memuat nama layanan, model, atau konfigurasi yang dipakai.
 */
export class PublicError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Pesan untuk pengguna: hanya `PublicError` yang ditampilkan apa adanya; selain itu `fallback`. */
export function publicMessage(err: unknown, fallback = "Terjadi kesalahan. Coba lagi sebentar lagi.") {
  return err instanceof PublicError ? err.message : fallback;
}
