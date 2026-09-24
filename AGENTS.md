<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Catatan proyek untuk AI (baca sebelum mengubah apa pun)

## Tentang aplikasi
**mahasiswa.app** adalah platform belajar AI untuk mahasiswa **semua jurusan** di Indonesia. Pengguna upload materi (PDF/DOCX/PPTX/TXT/foto), lalu AI membuat ringkasan, flashcard (SM-2), kuis, dan prediksi soal ujian. Ada juga bantuan tugas, presentasi (.pptx), English Lab (speaking, writing, kosakata, modul ajar), streak/XP/leaderboard, timer fokus, dan profil dengan foto. Seluruh UI berbahasa Indonesia.

Stack: Next.js 16 (App Router, Turbopack) + Tailwind CSS 4 + MongoDB lokal (Mongoose) + auth JWT sendiri (`jose`, cookie `mhs_session`). AI dipanggil lewat API yang kompatibel OpenAI (Nous Portal) dan diatur lewat env. Jalankan dengan `npm run dev`; MongoDB harus sudah jalan (`scripts/start-db.mjs`).

## Referensi desain: pelajarin.ai
Pemilik proyek membandingkan setiap tampilan dengan **pelajarin.ai** (aplikasi belajar AI Indonesia). Kamu tidak bisa melihatnya, jadi ikuti deskripsi ini. Tiru nuansanya, jangan menjiplak teks atau logonya.
- **Warna:** oranye sebagai warna utama (`--primary`), latar putih/abu sangat muda dengan gradien oranye-kuning lembut; mode gelap navy/hitam. Semua warna lewat token di `src/app/globals.css` (paper, card, raised, ink, muted, line, primary, primary-soft, sun, success, info, danger). Jangan hardcode warna baru.
- **Font:** Poppins untuk teks, Quicksand (bulat) untuk judul h1–h3. Ukuran dasar 15px (`html { font-size: 93.75% }`). Judul halaman 26px (HP) / 30px (desktop). Jangan terlalu besar; pemilik sudah pernah protes "terlalu gede".
- **Kartu:** `rounded-3xl border-2 border-line bg-card`. Hover **hanya** mengubah garis tepi jadi oranye (class `.lift`). Tanpa efek naik, bayangan besar, gradien, atau ikon berputar; itu sudah ditolak ("berlebihan").
- **Chip ikon:** lingkaran berwarna muda dengan ikon berwarna (`IconChip` di `src/components/ui.tsx`).
- **Tombol utama:** oranye dengan bayangan bawah "3D" (`.btn-3d`).
- **Sidebar desktop** (`src/components/Sidebar.tsx`, lebar 240px): logo, label kecil "MENU", daftar ikon + teks (tinggi 40px, teks 14px, ikon 18px). Menu aktif memakai latar oranye muda dan teks oranye, tanpa garis/outline. Di bawah garis pemisah ada: Disematkan (ciutkan sidebar jadi rail ikon 62px yang melebar saat hover), Mode Gelap/Terang, dan Keluar. Menu: Dashboard, Ujian, Mata Kuliah, English Lab, Streak, Leaderboard, Profil.
- **Mobile:** tombol hamburger bulat (latar kartu + border) yang menempel di kiri atas dan membuka laci dari kiri. Tanpa strip header selebar layar, tanpa bottom nav.
- **Dropdown:** pakai `src/components/Dropdown.tsx`, bukan `<select>`/`<option>` bawaan (dianggap "jadul").
- **Popup Materi Baru:** `src/components/NewMaterial.tsx`, berupa grid pilihan sumber (Dokumen, Foto, Teks, YouTube—segera hadir).
- **Sudah ditolak:** tema ungu/indigo "AI generik", tema krem/serif ala buku catatan, tema biru-abu, rail ikon sebagai default, kartu streak/profil/tombol upload di sidebar, scrollbar bergaya.

## Prinsip produk
- Untuk **semua jurusan**. Jawaban onboarding (jenjang, bidang, tujuan, waktu belajar, gaya penjelasan, gaya bahasa) dipakai untuk **mempersonalisasi AI** seperti guru/psikolog yang memahami muridnya (`preferencesPrompt` di `src/lib/onboarding.ts`, dipanggil lewat `userProfilePrompt` di `src/lib/study.ts`). **Jangan** menyembunyikan fitur berdasarkan bidang.
- Bantuan tugas bersifat memandu (mendidik), bukan langsung memberi jawaban.

## Cara kerja dengan pemilik proyek
- Balas **singkat** dalam bahasa Indonesia. Pemilik tidak suka penjelasan panjang.
- **Jangan** ambil screenshot, jalankan Playwright/E2E, atau tes AI yang lama. Cukup `npx tsc --noEmit -p .` dan `npx eslint <file>`; pemilik mengecek tampilan sendiri lalu memberi masukan.
- Commit hanya kalau diminta. API key (Nous, Mistral, Groq) **hanya** di `.env.local` (di-gitignore); jangan pernah hardcode atau commit.
- Jangan hapus data pengguna secara massal (misalnya isi `storage/uploads`). Data uji (akun `desain*@t.id`) hapus secara spesifik saja.

## Jebakan teknis
- **Tailwind 4 + CSS global:** aturan elemen global (`*`, `h1`, `select`, `:focus-visible`) harus di dalam `@layer base`. Kalau tidak, aturan itu mengalahkan class Tailwind (dulu menyebabkan outline oranye di menu aktif dan warna border yang tidak berubah).
- **Custom variant:** `dark:` memakai `[data-theme="dark"]` dan `collapsed:` memakai `[data-sidebar="collapsed"]`; keduanya dipasang di `<html>` oleh skrip di `src/app/layout.tsx`. Gabungan `lg:collapsed:` tidak ter-generate, jadi pakai CSS biasa (lihat `.app-main` di `globals.css`).
- **Mongoose:** model di-cache. Setelah mengubah schema (misalnya `src/models/User.ts`), restart server dev; kalau tidak, field baru diam-diam dibuang.
- **Next.js 16:** API-nya berbeda dari versi lama. Baca `node_modules/next/dist/docs/` sebelum memakai API yang belum pernah dipakai di proyek ini.
- **Foto profil** disimpan sebagai Buffer di User (`avatar`, `select: false`) dan disajikan lewat `/api/avatar/[id]?v=<avatarAt>`.

## Belum dikerjakan / perlu dicek
- Sumber materi YouTube, audio, dan video belum ada (di popup tertulis "Segera hadir").
- Halaman dalam English Lab (Speaking, Cek Tulisan, Kosakata, Modul Ajar) belum disesuaikan dengan gaya desain baru.
- Timer fokus (`src/components/FocusTimer.tsx`): setelah menutup panel pengaturan, tombol "Mulai" belum pernah dites. Tes otomatis yang dihentikan di tengah jalan tidak menemukannya, jadi cek dulu apakah tombolnya muncul.
- Belum ada paket Pro; jangan buat tombol "Tingkatkan Pro".
