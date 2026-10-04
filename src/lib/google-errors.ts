// Kode galat "Masuk dengan Google" yang dibawa lewat ?error= ke halaman Masuk/Daftar/Kenalan.
// Hanya kode tetap yang diterjemahkan ke teks (teks dari URL tidak pernah ditampilkan apa adanya).
const MESSAGES: Record<string, string> = {
  google_gagal: "Gagal masuk dengan Google. Coba lagi, atau masuk dengan email.",
  google_batal: "Masuk dengan Google dibatalkan.",
  google_email: "Email akun Google-mu belum terverifikasi, jadi belum bisa dipakai.",
  google_batas: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit.",
  diblokir: "Akunmu sedang diblokir. Kalau menurutmu ini keliru, hubungi pengelola mahasiswa.app.",
};

/** Halaman asal tombol Google: ke sanalah galat dikembalikan (tamu yang sedang kenalan tidak dilempar ke /login). */
export type Back = "/login" | "/register" | "/onboarding";

export function googleErrorMessage(code: string | null | undefined) {
  return code && Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : "";
}
