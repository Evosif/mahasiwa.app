---
paths:
  - "src/app/belajar/**"
  - "src/lib/guides.ts"
---

# Panduan Belajar (/belajar)

Konten SEO publik untuk mahasiswa yang mencari cara belajar / catatan / prediksi soal di Google & Bing. Dibangun 2026-10-10 atas izin pemilik ("boleh"), setelah landing page dinyatakan "sudah ok" dan TIDAK boleh diubah untuk ini — jangan menambah tautan panduan ke landing page.

## Struktur
- **Data:** `src/lib/guides.ts` (murni, tanpa server-only) — daftar `GUIDES`: `{ slug, title, desc, nav, keywords, updated, body (Markdown), faqs }`. Tambah panduan = tambah satu objek; sitemap dan daftar "Panduan lain" mengikuti otomatis. Header `/belajar` sengaja TANPA tautan tengah (pemilik 2026-10-23: semua panduan "numpuk", 3 tautan inti pun ditolak — biarkan kosong) — `nav` hanya dokumentasi; tambah panduan tidak menambah apa pun di header.
- **Halaman:** `src/app/belajar/` — `layout.tsx` (bingkai publik ala Pusat Bantuan: `LandingNav` + kaki sederhana), `page.tsx` (daftar panduan), `[slug]/page.tsx` (artikel). Gaya sengaja polos seperti dokumentasi: h1 + `ArticleBody` (dipakai ulang dari `@/app/bantuan/ArticleBody`), FAQ `<details>` seperti FAQ landing, kartu CTA `rounded-3xl border-2 border-line bg-card` → `/register`, tanpa maskot/ilustrasi.
- **JSON-LD per artikel:** Article + BreadcrumbList + FAQPage (jawaban FAQ harus berdiri sendiri; juga dipakai Google). Nonce CSP dari header `x-nonce`, sama seperti landing dan bantuan.

## Aturan
- Halaman publik: terdaftar di `PUBLIC`/`isPublic` di `src/proxy.ts` (`/belajar` + awalan `/belajar/`), `alternates.canonical` di `generateMetadata`, dan `src/app/sitemap.ts` (`lastModified` = `updated` panduan, bukan tanggal deploy).
- Isi harus tetap valid secara pedagogis (retrieval practice, spaced repetition, Feynman, soal tahun lalu) — selaras prinsip AGENTS.md §6, tidak menjanjikan "bocoran", tidak mengarang klaim/testimoni.
- Tanpa nama vendor/model/teknologi; hanya "mahasiswa.app" dan "AI" (aturan §10).
- `title` ≤ 60 karakter (template root menambah "· Mahasiswa.app"), `desc` ≤ 160.
- Mengubah isi artikel besar → perbarui `updated` supaya sitemap & JSON-LD `dateModified` ikut.
- Tautan silang: artikel saling menaut + `/register`; footer Pusat Bantuan menaut `/belajar` (ditambahkan 2026-10-10). Jangan sentuh footer landing.
- **Tautan silang ke Pusat Bantuan (2026-10-12, alasan SEO: artikel `/bantuan/*` lama "di-crawl/ditemukan - tidak diindeks" di Search Console):** tiap panduan punya field `help` (slug artikel `src/lib/help.ts`). Panduan menampilkan "Baca juga di Pusat Bantuan" di akhir halaman; artikel bantuan yang disebut menampilkan "Panduan belajar terkait" balik (pemetaan balik otomatis dari `GUIDES`). Tambah panduan baru → isi `help`-nya.
