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
| `AUTH_SECRET` | string acak ≥ 32 karakter untuk menandatangani sesi (wajib di produksi) |
| `APP_URL` | alamat publik (wajib di produksi): penampil Microsoft Office, tautan reset kata sandi, sitemap, gambar pratinjau |
| `RESEND_API_KEY` / `EMAIL_FROM` | email "Lupa kata sandi" lewat Resend; kosong = pengguna diminta menghubungi admin (admin membuat tautan reset di `/admin/pengguna/<id>`) |
| `CONTACT_EMAIL` | kontak di Kebijakan Privasi & Ketentuan Layanan |

## Publish (produksi)

1. **Server:** jalankan di VPS/container dengan **disk permanen** (file unggahan disimpan di `storage/uploads`) dan **satu instance**
   (batas permintaan & cache ada di memori). Platform serverless seperti Vercel tidak cocok tanpa memindahkan file ke object storage.
2. **Database:** MongoDB produksi (mis. Atlas) di `MONGODB_URI`, dengan backup harian.
3. **Env wajib:** `AUTH_SECRET` (≥32 karakter acak), `APP_URL` (https), `NOUS_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`;
   disarankan `RESEND_API_KEY` + `EMAIL_FROM` dan `CONTACT_EMAIL`.
4. **Build & jalan:** `npm ci && npm run build && npm start` di belakang HTTPS (reverse proxy seperti Caddy/Nginx; header
   `X-Forwarded-For`/`Host` diteruskan). Batas unggah 100 MB per file: naikkan juga batas body di reverse proxy.
5. **Setelah online:** buka `/admin` dengan akun admin (`ADMIN_EMAILS` di `src/lib/admin.ts`), tandai akun uji sebagai "akun uji",
   dan cek halaman `/privasi`, `/ketentuan`, `/lupa-sandi`, serta pratinjau tautan di WhatsApp.

## Struktur

```
src/app/(auth)        login, register
src/app/(app)         dashboard, materi/[id]/…, ujian, mata-kuliah, streak, leaderboard, profil
src/app/(admin)       dasbor admin
src/app/b/[token]     catatan yang dibagikan (tanpa login)
src/app/api           route handler (unggah, AI, chat stream, …)
src/lib               ai.ts (Groq/Nous + cadangan), study.ts (semua fitur AI belajar), chapters.ts, extract.ts (OCR), xp.ts, auth.ts
src/models            skema Mongoose
```

Catatan untuk AI assistant ada di `AGENTS.md`.
