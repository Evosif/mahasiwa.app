---
paths:
  - "src/app/bantuan/**"
  - "src/lib/help.ts"
---

# Pusat Bantuan (/bantuan)

> Dipindahkan dari `AGENTS.md` (2026-09-30); aturan umum proyek tetap di sana.

- **Pusat Bantuan** (`/bantuan`, 2026-09-29; menggantikan popup "Bantuan belajar" di sidebar): halaman publik tanpa sidebar (bisa dibuka tanpa akun; `/bantuan` & `/bantuan/*` di `PUBLIC` `src/proxy.ts`, masuk sitemap). **Sengaja polos seperti dokumentasi**: versi pertama (ubin kategori berikon warna, kartu artikel, badge "Pusat Bantuan" di header, pil "Sering dicari", bercak cahaya latar, kotak kontak berlatar oranye, label "N menit baca") **ditolak** pemilik ("slop", "gak perlu card dan badge"). Jangan dipasang lagi. Isinya: header `HelpHeader` (logo, tautan Memulai/Materi/Latihan/Akun, tema, Masuk/Dashboard; polos di puncak lalu pil mengambang hampir solid saat digulir), judul "Ada yang bisa kami bantu?" + kolom cari (judul, ringkasan, kata kunci, isi; `?q=`), lalu tiap kategori = judul di kiri + **daftar teks berpemisah garis tipis** di kanan (`ArticleRow`/`ArticleList` di `ui.tsx`; hover: judul oranye + panah); artikel `/bantuan/[slug]` (jalur navigasi, judul, isi Markdown `ArticleBody`: daftar bernomor = langkah berlingkaran `.help-prose`, `>` = catatan bergaris kiri oranye, `> **Penting:**` = garis kuning; daftar sekategori di kanan desktop; "Baca juga" berupa daftar); bagian "Masih butuh bantuan?" tanpa kotak (email `CONTACT_EMAIL`, tanpa itu → Laporkan kesalahan). Semua isi di `src/lib/help.ts`. **Setiap menambah/mengubah/menghapus fitur, perbarui artikel yang membahasnya** (angka batas, label tombol, alur) supaya bantuan tidak menyesatkan.
