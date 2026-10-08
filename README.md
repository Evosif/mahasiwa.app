# mahasiswa.app

Platform belajar berbasis AI untuk mahasiswa Indonesia dari semua jurusan (terinspirasi pelajarin.ai).

## Fitur

**Belajar dari materi**
- **Materi** — unggah PDF, DOCX, PPTX, TXT, MD, foto/scan (Mistral OCR), tautan YouTube (transkrip), atau tempel teks → AI menyusun bab dan menulis catatan tiap bab
- **Catatan bab** — editor ala Notion (menu "/", seleksi → Tanya AI / Ubah dengan AI), Chat AI per bab, "Jelaskan dengan kata-katamu" (Teknik Feynman)
- **Mind Map, Istilah, Chat** — gambaran besar, arti istilah + "Pahami lebih dalam", tutor per materi
- **Latihan** — Flashcards (SM-2), Kuis (pilihan ganda, benar/salah, isian), Soal Ujian (esai + penilaian AI), Ringkasan Kilat
- **Dokumen** — pratinjau file asli (PDF, Office, slide, foto, video YouTube)
- **Bagikan catatan** — tautan publik hanya-baca per bab/flashcard

**Lainnya**
- **Ujian** — prediksi soal dari soal ujian lama
- **Mata Kuliah** — kelompok materi + tanggal ujian (hitung mundur di Dashboard)
- **Streak, XP, Leaderboard** (pribadi & kampus), Timer Fokus
- **Admin** (`/admin`) — statistik pemakaian untuk akun admin

## AI

| Kebutuhan | Penyedia |
| --- | --- |
| Cepat: kerangka & catatan bab, kuis, prediksi soal materi, mind map, Ringkasan Kilat | **Groq** (`openai/gpt-oss-120b`), cadangan DeepSeek |
| Tutor/chat, penilaian jawaban, penjelasan istilah, prediksi soal ujian | **Nous** (`deepseek/deepseek-v4.1-flash`, cadangan `deepseek-v4-flash`) |
| OCR dokumen & gambar | **Mistral OCR** |
| Rekaman audio (materi lama) | **Groq Whisper** |

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MongoDB (Mongoose) · TipTap · KaTeX

Data disimpan lokal: database di `./data/db`, file upload di `./storage/uploads`.

## Menjalankan

```bash
npm install
cp .env.example .env.local     # isi NOUS_API_KEY dan AUTH_SECRET
npm run setup:db               # (Windows, sekali saja) unduh MongoDB portable ke ./.local
npm run dev                    # nyalakan MongoDB lokal bila belum jalan, lalu web → http://localhost:3000
```

Jika MongoDB sudah terpasang di sistem, lewati `setup:db` — MongoDB dari PATH yang dipakai. `npm run db` menjalankan MongoDB saja.

Pemeriksaan: `npm run typecheck` dan `npm run lint`.

Skrip lain di `scripts/`: `seed-leaderboard-demo.mjs` (akun demo leaderboard, hanya MongoDB lokal; `--remove` untuk
menghapus), `update-campus-data.py` (perbarui `src/data/campuses.json` dari data PDDikti), `eval/` (materi uji kualitas
catatan AI lintas jurusan).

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
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | "Lanjutkan dengan Google" di Masuk, Daftar, dan Kenalan (opsional; kosong = tombol tidak tampil). Authorized redirect URI di Google Cloud Console: `<APP_URL>/api/auth/google/callback` (dev: `http://localhost:3000/api/auth/google/callback`) |
| `RESEND_API_KEY` / `EMAIL_FROM` | email "Lupa kata sandi" lewat Resend; kosong = pengguna diminta menghubungi admin (admin membuat tautan reset di `/admin/pengguna/<id>`) |
| `RESET_EMAIL_DAILY_LIMIT` | batas total email reset per hari untuk seluruh aplikasi (bawaan 100, sesuai paket gratis Resend); ditambah 10/jam per IP dan 3/jam per email |
| `CONTACT_EMAIL` | kontak di Kebijakan Privasi & Ketentuan Layanan |
| `TRUSTED_PROXY` | set `1` hanya di produksi di belakang reverse proxy tepercaya: batas permintaan per-IP membaca IP klien dari entri terakhir `X-Forwarded-For`. Tanpa ini header dari klien diabaikan (tidak bisa dipalsukan untuk mengakali batas login/daftar) |

## Publish (produksi)

1. **Server:** jalankan di VPS/container dengan **disk permanen** (file unggahan disimpan di `storage/uploads`) dan **satu instance**
   (batas permintaan & cache ada di memori). Platform serverless seperti Vercel tidak cocok tanpa memindahkan file ke object storage.
2. **Database:** MongoDB produksi (mis. Atlas) di `MONGODB_URI`, dengan backup harian.
3. **Env wajib:** `AUTH_SECRET` (≥32 karakter acak), `APP_URL` (https), `NOUS_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`;
   disarankan `RESEND_API_KEY` + `EMAIL_FROM` dan `CONTACT_EMAIL`.
4. **Build & jalan:** `npm ci && npm run build && npm start` di belakang HTTPS (reverse proxy seperti Caddy/Nginx; header
   `X-Forwarded-For`/`Host` diteruskan) dan set `TRUSTED_PROXY=1` — batas percobaan login/daftar per-IP mengambil IP klien
   dari entri terakhir header proksi. Batas unggah 100 MB per file (maks. 5 file per materi = 500 MB):
   naikkan juga batas body di reverse proxy (mis. `client_max_body_size 512m;` di Nginx).
5. **Setelah online:** buka `/admin` dengan akun admin (`ADMIN_EMAILS` di `src/lib/admin.ts`), tandai akun uji sebagai "akun uji",
   dan cek halaman `/privasi`, `/ketentuan`, `/lupa-sandi`, serta pratinjau tautan di WhatsApp.
6. **Percepat indeksasi (Bing/Yandex):** kirim URL lewat IndexNow — key ada di `public/indexnow-<key>.txt`
   (file ini publik, di-allow `src/proxy.ts`; URL-nya `https://mahasiswa.app/<key>.txt`):
   `curl -X POST https://api.indexnow.org/indexnow -H "Content-Type: application/json" -d '{"host":"mahasiswa.app","key":"<key>","keyLocation":"https://mahasiswa.app/<key>.txt","urlList":["https://mahasiswa.app/", "…"]}'`.
   Google tidak memakai IndexNow; untuk Google cukup sitemap + Search Console.

## Struktur

```
src/app/page.tsx      landing page
src/app/(auth)        login, register, lupa-sandi, reset-sandi
src/app/(app)         dashboard, materi/[id]/…, ujian, mata-kuliah, flashcard, cari, streak, level, leaderboard, profil
src/app/(admin)       dasbor admin (/admin, hanya ADMIN_EMAILS; selain admin dapat 404)
src/app/(legal)       privasi, ketentuan
src/app/onboarding    kenalan tanpa akun
src/app/bantuan       Pusat Bantuan (isi di src/lib/help.ts)
src/app/b/[token]     catatan yang dibagikan (tanpa login)
src/app/api           route handler (unggah, AI, chat stream, …)
src/components        komponen bersama (ui.tsx, Modal, Dropdown, Markdown, Mascot, …); landing/ untuk landing page
src/lib               ai.ts (Groq/Nous + cadangan), study.ts (semua fitur AI belajar), chapters.ts, extract.ts (OCR), xp.ts, auth.ts
src/models            skema Mongoose
src/proxy.ts          cek login & daftar halaman publik
scripts/              dev server, MongoDB lokal, skrip data, materi uji AI
docs/                 panduan uji pengguna
backup/               cadangan fitur/logo yang sudah dihapus (.txt, tidak ikut build)
```

Catatan untuk AI assistant ada di `AGENTS.md` (aturan umum) dan `.claude/rules/` (detail per fitur).
