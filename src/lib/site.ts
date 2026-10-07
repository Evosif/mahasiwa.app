/** Alamat publik situs untuk metadata/sitemap (APP_URL). Tanpa APP_URL (pengembangan) memakai localhost. */
export const siteUrl = () => (process.env.APP_URL?.trim().replace(/\/+$/, "") || "http://localhost:3000");

/** Judul & deskripsi untuk mesin pencari dan pratinjau tautan (root layout + halaman depan).
 *  Hanya FORMAT judul yang mengikuti pelajarin.ai ("Nama - Slogan Huruf Kapital"); kata-katanya harus milik
 *  sendiri (slogan mereka "Platform Belajar AI untuk …" jangan dipakai, pemilik: "jangan plagiat").
 *  Jaga judul ≤ 60 dan deskripsi ≤ 160 karakter supaya tidak terpotong di hasil Google. */
export const SITE_NAME = "Mahasiswa.app"; // huruf besar di judul tab & metadata (permintaan pemilik); logo dan teks halaman tetap huruf kecil
export const SITE_TITLE = `${SITE_NAME} - Pahami Materi Kuliah dengan AI, Siap UTS/UAS`;
export const SITE_DESCRIPTION =
  "Ubah PDF, slide, atau foto catatan kuliah jadi ringkasan per bab, kuis, flashcard, dan prediksi soal UTS/UAS dengan AI. Gratis untuk mahasiswa semua jurusan.";

/** Nama maskot: dipakai saat ia memperkenalkan diri (layar sambutan Kenalan). Ganti di sini saja. */
export const MASCOT_NAME = "Maha";

/** Akun Instagram resmi (kaki landing page, JSON-LD). */
export const INSTAGRAM = { handle: "@mahasiswa.app", url: "https://www.instagram.com/mahasiswa.app/" };

/** Kontak di kaki landing page (& JSON-LD). Kota = tempat pengelola, tanpa alamat lengkap. */
export const SUPPORT_EMAIL = "support@mahasiswa.app";
export const LOCATION = { city: "Palangka Raya", region: "Kalimantan Tengah" };
