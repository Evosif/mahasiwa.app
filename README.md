<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="public/logo-light.svg">
    <img src="public/logo-light.svg" alt="mahasiswa.app" width="240">
  </picture>
</p>

<p align="center">
  <b>Platform belajar berbasis AI untuk mahasiswa Indonesia dari semua jurusan.</b><br>
  Produk startup edtech Indonesia — <a href="https://mahasiswa.app">mahasiswa.app</a>
</p>

Unggah materi kuliah (PDF, DOCX, PPTX, TXT, Markdown, foto/scan, video YouTube, atau tempel teks), lalu AI menyusun catatan per bab, mind map, istilah, flashcard, kuis, soal ujian, dan Ringkasan Kilat — dengan personalisasi dari profil belajar pengguna.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)

## Fitur

**Belajar dari materi**
- **Materi** — unggah hingga 5 file (100 MB/file; audio maks. 25 MB) atau tautan YouTube (transkrip subtitle) → AI menyusun bab dan menulis catatan tiap bab, lengkap dengan istilah kunci dan judul otomatis
- **Catatan bab** — editor ala Notion (menu `/`, seleksi → Tanya AI / Ubah dengan AI), mode catatan Kilat / Standar / Lengkap, revisi bab dengan AI, dan tombol "Laporkan kesalahan"
- **Mind Map, Istilah, Chat** — peta konsep per bab (bisa disusun ulang, layar penuh, unduh PNG), daftar istilah + "Pahami lebih dalam", tutor AI per materi / per bab
- **Latihan** — Flashcards (SM-2), Kuis (pilihan ganda, benar/salah, isi titik-titik), Soal Ujian esai dengan penilaian AI, Ringkasan Kilat
- **Dokumen** — pratinjau file asli (PDF, Office, slide, foto, video YouTube) beserta ekspor PDF
- **Bagikan catatan** — tautan publik hanya-baca per bab/flashcard

**Lainnya**
- **Ujian** — prediksi soal baru + kunci jawaban dari kumpulan soal ujian lama
- **Mata Kuliah** — kelompokkan materi dan atur tanggal ujian (hitung mundur di Dashboard)
- **Progres** — streak, XP, level, Leaderboard (pribadi & kampus), Timer Fokus
- **Akun** — masuk/daftar email, "Lanjutkan dengan Google" (opsional), lupa/reset kata sandi, foto profil, hapus akun
- **Admin** (`/admin`) — statistik pemakaian, moderasi pengguna, laporan kesalahan, demografi & analitik onboarding tamu

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · MongoDB (Mongoose 9) · TipTap 3 · KaTeX · zod · Vitest

| Kebutuhan AI | Penyedia |
| --- | --- |
| Cepat: kerangka & catatan bab, kuis, prediksi soal materi, mind map, Ringkasan Kilat | **Groq** (`openai/gpt-oss-120b`), cadangan DeepSeek |
| Tutor/chat, penilaian jawaban, penjelasan istilah, prediksi soal ujian | **Nous** (`deepseek/deepseek-v4.1-flash`, cadangan `deepseek-v4-flash`) |
| OCR dokumen & gambar | **Mistral OCR** |
| Rekaman audio | **Groq Whisper** |

Data disimpan lokal: database di `./data/db`, file upload di `./storage/uploads`.

## Menjalankan

```bash
npm install
cp .env.example .env.local     # isi NOUS_API_KEY dan AUTH_SECRET
npm run setup:db               # (Windows, sekali saja) unduh MongoDB portable ke ./.local
npm run dev                    # nyalakan MongoDB lokal bila belum jalan, lalu web → http://localhost:3000
```

Jika MongoDB sudah terpasang di sistem, lewati `setup:db` — MongoDB dari PATH yang dipakai. `npm run db` menjalankan MongoDB saja.

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | MongoDB lokal (bila perlu) + Next.js dev server |
| `npm run db` | MongoDB lokal saja |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Unit test Vitest untuk fungsi murni `src/lib` |
| `npm run build` / `npm start` | build & jalankan produksi |

Skrip lain di `scripts/`: `seed-leaderboard-demo.mjs` (akun demo leaderboard, hanya MongoDB lokal; `--remove` untuk menghapus), `update-campus-data.py` (perbarui `src/data/campuses.json` dari data PDDikti), `eval/` (materi uji kualitas catatan AI lintas jurusan).

## Konfigurasi (`.env.local`)

| Variabel | Keterangan |
| --- | --- |
| `MONGODB_URI` | default `mongodb://127.0.0.1:27017/mahasiswa_app` |
| `NOUS_API_KEY` | API key Nous Portal (`sk-nous-…`) |
| `AI_BASE_URL` | `https://inference-api.nousresearch.com/v1` |
| `AI_MODEL` / `AI_FALLBACK_MODEL` | default `deepseek/deepseek-v4.1-flash` / `deepseek/deepseek-v4-flash` |
| `GROQ_API_KEY` | API key Groq (fitur cepat & transkripsi) |
| `GROQ_MODEL` | default `openai/gpt-oss-120b` |
| `GROQ_WHISPER_MODEL` | default `whisper-large-v3-turbo` |
| `MISTRAL_API_KEY` | API key Mistral untuk OCR dokumen & gambar |
| `MISTRAL_OCR_MODEL` | default `mistral-ocr-latest` |
| `AUTH_SECRET` | string acak ≥ 32 karakter untuk menandatangani sesi & token penampil Office — wajib di semua lingkungan; `npm run dev` membuatnya otomatis bila belum ada |
| `APP_URL` | alamat publik (wajib di produksi): penampil Microsoft Office, tautan reset kata sandi, sitemap, gambar pratinjau |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | "Lanjutkan dengan Google" (opsional; kosong = tombol tidak tampil). Authorized redirect URI: `<APP_URL>/api/auth/google/callback` |
| `RESEND_API_KEY` / `EMAIL_FROM` | email "Lupa kata sandi" lewat Resend; kosong = pengguna diminta menghubungi admin |
| `RESET_EMAIL_DAILY_LIMIT` | batas total email reset per hari (bawaan 100) |
| `CONTACT_EMAIL` | kontak di Kebijakan Privasi & Ketentuan Layanan |
| `TRUSTED_PROXY` | set `1` hanya di produksi di belakang reverse proxy tepercaya (membaca IP klien dari entri terakhir `X-Forwarded-For`) |

## API

Semua endpoint berada di bawah `/api`. Respons error berbentuk `{ "error": "pesan" }` dengan status HTTP sesuai (400/401/403/404/409/413/429/500).

**Aturan umum**
- Endpoint ber-sesi memakai cookie login (JWT) dan dibungkus `withAuth`: wajib login, memvalidasi parameter `id`, serta membatasi permintaan per pengguna (**120/menit**, GET juga 120/menit). POST ke `/api/chat`, `/api/exam-predictions`, dan `/api/materials` dibatasi lebih ketat: **12/menit** dan **300/hari**.
- Endpoint publik tidak memerlukan sesi (auth, kampus, analitik onboarding tamu, file penampil Office bertoken).
- Upload materi: maks. 5 file × 100 MB (audio maks. 25 MB/file); prediksi ujian: maks. 10 file × 100 MB.
- Proses AI berjalan di latar belakang (`after`): endpoint pembuatan mengembalikan `id`, lalu status dipantau lewat `GET` endpoint terkait.

### Autentikasi & akun publik

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Daftar email & kata sandi (`{ email, password }`, sandi ≥ 8 karakter) |
| `POST` | `/api/auth/login` | Masuk (`{ email, password }`) |
| `POST` | `/api/auth/logout` | Keluar (hapus cookie sesi) |
| `GET` | `/api/auth/logout` | Hapus cookie lalu arahkan ke `/login` (dipakai saat sesi dicabut) |
| `POST` | `/api/auth/forgot` | Kirim email tautan reset (`{ email }`); jawaban selalu sama |
| `POST` | `/api/auth/reset` | Simpan kata sandi baru dari token (`{ token, password }`) lalu masuk |
| `GET` | `/api/auth/google` | Mulai OAuth Google (`?from=/login\|/register\|/onboarding&next=…`) |
| `GET` | `/api/auth/google/callback` | Callback OAuth Google |
| `GET` | `/api/campuses` | Cari daftar kampus (`?q=`) |
| `POST` | `/api/onboarding/track` | Analitik tamu Kenalan (`{ gid, event, step?, answers?, error?, meta? }`) |
| `GET` | `/api/office/[token]/[name]` | File DOCX/PPTX untuk penampil Microsoft Office (token bertanda tangan) |

### Materi & catatan

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/materials` | Buat materi (multipart: `files`/`file`, `text`, atau `youtube`; `subject` wajib; `mode`/`tone`/`language` opsional) → `{ id }`, catatan ditulis di latar |
| `GET` | `/api/materials/[id]` | Status proses (`status`, `progress`, `error`, `title`) |
| `PATCH` | `/api/materials/[id]` | Tandai bab dibaca (`{ readChapter }`) atau ubah judul/mata kuliah (`{ title?, subject? }`) |
| `DELETE` | `/api/materials/[id]` | Hapus materi beserta bab, kuis, flashcard, chat, mind map, istilah, dan file |
| `POST` | `/api/materials/[id]/retry` | Proses ulang materi ("Coba lagi" / "Buat ulang semua catatan") |
| `GET` | `/api/materials/options` | Daftar mata kuliah + pengaturan awal "Atur Catatan" |
| `PUT` | `/api/materials/[id]/chapters` | Susun ulang / ganti judul / tambah / hapus bab (`{ chapters: [{ from, title }] }`) |
| `PATCH` | `/api/materials/[id]/chapters/[n]` | Simpan isi bab (`{ title?, body }`) dengan pengecekan konflik |
| `POST` | `/api/materials/[id]/chapters/[n]` | Tulis ulang bab dengan AI (`{ feedback? }`) |
| `POST` | `/api/materials/[id]/chapters/[n]/revise` | "Ubah dengan AI" teks terpilih (`{ text, instruction }`) → `{ markdown }` |
| `GET` / `PATCH` | `/api/materials/[id]/share` | Status/atur bagian yang dibagikan (`{ chapters?, flashcards? }`) |
| `GET` | `/api/files/[id]` | File asli materi (`?f=<n>` untuk materi multi-file) |
| `GET` | `/api/files/[id]/media` | Gambar di dalam slide PPTX (`?f=<file>&p=…`) |
| `GET` | `/api/youtube/preview` | Pratinjau judul & channel video (`?id=<videoId>`) |

### Belajar & latihan

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/materials/[id]/mindmap` | Mind map bab (`{ chapter, force? }`) → `{ tree }` |
| `POST` | `/api/materials/[id]/terms` | "Pahami lebih dalam" satu istilah (`{ term }`) |
| `POST` | `/api/materials/[id]/summary-sheet` | Ringkasan Kilat (`{ force? }`) → `{ md }` |
| `POST` | `/api/materials/[id]/predictions` | Buat 8 prediksi soal esai materi |
| `POST` | `/api/materials/[id]/predictions/[i]/answer` | Contoh jawaban A untuk soal ke-`i` → `{ answer }` |
| `POST` | `/api/materials/[id]/predictions/[i]/check` | Nilai jawaban esai (`{ answer }`) |
| `POST` | `/api/materials/[id]/quiz` | Buat kuis (`{ count, difficulty, type: "pg"\|"bs"\|"isian", chapters }`) → `{ id }` |
| `POST` | `/api/quiz/[id]/attempt` | Nilai jawaban kuis (`{ answers: (number\|string)[] }`) |
| `POST` | `/api/quiz/[id]/cards` | Ubah soal yang salah menjadi flashcard (`{ indices }`) |
| `POST` | `/api/materials/[id]/flashcards` | Buat flashcard AI (`{ count, replace? }`) → kartu terbaru |
| `POST` | `/api/flashcards` | Tambah kartu manual (`{ materialId, front, back, topic? }`) |
| `PATCH` / `DELETE` | `/api/flashcards/[id]` | Ubah isi kartu / hapus kartu |
| `POST` | `/api/flashcards/[id]/review` | Ulas kartu SM-2 (`{ grade: 0–3 }`) → `{ dueAt, interval }` |

### Chat AI

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/chat` | Kirim pesan tutor (`{ message, threadId?, materialId?, chapter? }`); membalas stream teks + header `X-Thread-Id` |
| `GET` | `/api/chat/[id]` | Isi percakapan (`{ title, messages }`) |
| `DELETE` | `/api/chat/[id]` | Hapus percakapan |

### Ujian & mata kuliah

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/exam-predictions` | Buat prediksi dari soal ujian lama (multipart: `files`, `text`, `title`, `subject`, `examType`, `count`, `notes`, `materialId`) → `{ id }` |
| `GET` / `DELETE` | `/api/exam-predictions/[id]` | Status proses / hapus koleksi prediksi |
| `POST` | `/api/exam-predictions/[id]/retry` | Proses ulang prediksi |
| `GET` / `POST` | `/api/courses` | Daftar / tambah mata kuliah (`{ name }`) |
| `PATCH` / `DELETE` | `/api/courses/[id]` | Ganti nama / hapus mata kuliah (materi tidak ikut terhapus) |
| `PUT` | `/api/courses/[id]/exam` | Atur tanggal ujian (`{ date: "YYYY-MM-DD", label }`) atau hapus (`{ date: null }`) |

### Profil & lainnya

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/onboarding` | Simpan jawaban Kenalan (profil & preferensi belajar) |
| `PATCH` / `DELETE` | `/api/profile` | Ubah nama/kampus / hapus akun permanen (wajib sandi atau email) |
| `POST` / `DELETE` | `/api/profile/avatar` | Unggah / hapus foto profil (JPG/PNG/WEBP, maks. 1 MB) |
| `PUT` | `/api/profile/password` | Ganti kata sandi (wajib sandi lama; perangkat lain ikut keluar) |
| `PUT` | `/api/profile/privacy` | Pengaturan privasi (`{ boardOptOut }`) |
| `GET` | `/api/avatar/[id]` | Ambil foto profil (dibatasi sesuai hak lihat) |
| `POST` | `/api/reports` | "Laporkan kesalahan" catatan/soal |
| `POST` | `/api/track` | Detak waktu aktif & kunjungan halaman (`{ path, sec, view?, device?, pwa? }`) |

### Admin

Hanya untuk akun di `ADMIN_EMAILS`; selain admin mendapat 404.

| Metode | Endpoint | Keterangan |
| --- | --- | --- |
| `POST` | `/api/admin/pengguna/[id]` | Tindakan pada pengguna: `blokir`, `buka-blokir`, `paksa-keluar`, `sembunyikan`, `catatan`, `internal`, `reset-sandi` |
| `GET` | `/api/admin/pengguna/ekspor` | Ekspor daftar pengguna (CSV) sesuai filter |
| `GET` | `/api/admin/onboarding/ekspor` | Ekspor data onboarding tamu (CSV) |
| `PATCH` | `/api/admin/laporan/[id]` | Tandai laporan selesai / buka lagi (`{ resolved }`) |

## Publish (produksi)

1. **Server:** jalankan di VPS/container dengan **disk permanen** (file unggahan disimpan di `storage/uploads`) dan **satu instance** (batas permintaan & cache ada di memori). Platform serverless seperti Vercel tidak cocok tanpa memindahkan file ke object storage.
2. **Database:** MongoDB produksi (mis. Atlas) di `MONGODB_URI`, dengan backup harian.
3. **Env wajib:** `AUTH_SECRET` (≥ 32 karakter acak), `APP_URL` (https), `NOUS_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`; disarankan `RESEND_API_KEY` + `EMAIL_FROM` dan `CONTACT_EMAIL`.
4. **Build & jalan:** `npm ci && npm run build && npm start` di belakang HTTPS (reverse proxy seperti Caddy/Nginx; header `X-Forwarded-For`/`Host` diteruskan) dan set `TRUSTED_PROXY=1`. Batas unggah 100 MB per file (maks. 5 file per materi = 500 MB): naikkan juga batas body di reverse proxy (mis. `client_max_body_size 512m;` di Nginx).
5. **Setelah online:** buka `/admin` dengan akun admin (`ADMIN_EMAILS` di `src/lib/admin.ts`), tandai akun uji sebagai "akun uji", dan cek halaman `/privasi`, `/ketentuan`, `/lupa-sandi`, serta pratinjau tautan di WhatsApp.
6. **Percepat indeksasi (Bing/Yandex):** kirim URL lewat IndexNow — key ada di `public/indexnow-<key>.txt`:
   `curl -X POST https://api.indexnow.org/indexnow -H "Content-Type: application/json" -d '{"host":"mahasiswa.app","key":"<key>","keyLocation":"https://mahasiswa.app/<key>.txt","urlList":["https://mahasiswa.app/"]}'`.
   Google tidak memakai IndexNow; untuk Google cukup sitemap + Search Console.

## Struktur

```
src/app/page.tsx      landing page
src/app/(auth)        login, register, lupa-sandi, reset-sandi
src/app/(app)         dashboard, materi/[id]/…, ujian, mata-kuliah, flashcard, cari, streak, leaderboard, profil
src/app/(admin)       dasbor admin (/admin, hanya ADMIN_EMAILS; selain admin dapat 404)
src/app/(legal)       privasi, ketentuan
src/app/onboarding    kenalan tanpa akun
src/app/bantuan       Pusat Bantuan (isi di src/lib/help.ts)
src/app/b/[token]     catatan yang dibagikan (tanpa login)
src/app/api           route handler (lihat bagian API di atas)
src/components        komponen bersama (ui.tsx, Modal, Dropdown, Markdown, Mascot, …); landing/ untuk landing page; mindmap/ untuk viewer Mind Map
src/lib               ai.ts (Groq/Nous + cadangan), study/ (semua fitur AI belajar), chapters.ts, extract.ts (OCR), xp.ts, auth.ts, api.ts (withAuth)
src/models            skema Mongoose
src/proxy.ts          cek login, daftar halaman publik, dan CSP
scripts/              dev server, MongoDB lokal, skrip data, materi uji AI
docs/                 panduan uji pengguna
backup/               cadangan fitur/logo yang sudah dihapus (.txt, tidak ikut build)
```

Catatan untuk AI assistant ada di `AGENTS.md` (aturan umum) dan `.claude/rules/` (detail per fitur).

## Lisensi & Hak Cipta

**Proprietary — Seluruh hak cipta dilindungi.** mahasiswa.app adalah produk startup edtech Indonesia. Kode sumber, desain, logo, maskot, teks, dan aset lain dalam repositori ini adalah milik eksklusif **mahasiswa.app**.

Dilarang menyalin, memodifikasi, mendistribusikan, menjual, atau menggunakan bagian mana pun dari repositori ini — baik untuk kepentingan komersial maupun non-komersial — tanpa izin tertulis terlebih dahulu dari pemilik.

© 2026 mahasiswa.app. Seluruh hak cipta dilindungi. Untuk pertanyaan lisensi atau kerja sama: [support@mahasiswa.app](mailto:support@mahasiswa.app).
