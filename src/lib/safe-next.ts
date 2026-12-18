/**
 * Tujuan sesudah masuk (`?next=`): hanya alamat di situs ini. Ditolak: `//host`, `/\host` (browser membaca `\` sebagai `/`),
 * dan tab/baris baru yang dibuang parser URL. Satu sumber untuk proxy, form Masuk/Daftar, onboarding, dan login Google.
 */
export function safeNext(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.length > 300) return null;
  try {
    const u = new URL(raw, "http://local.invalid");
    return u.origin === "http://local.invalid" ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}
