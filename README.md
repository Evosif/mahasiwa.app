# mahasiswa.app

Platform belajar berbasis AI untuk mahasiswa Indonesia (terinspirasi pelajarin.ai).

## Fitur

**Belajar**
- **Materi** — upload PDF, DOCX, PPTX, TXT, MD, atau foto/scan (dibaca Mistral OCR) → ringkasan, istilah penting, kuis, flashcard, prediksi soal ujian
- **Review Harian** — flashcard materi + kosakata dengan spaced repetition (SM-2)
- **AI Tutor** — chat streaming, per materi atau umum, mengikuti preferensi belajar pengguna

**English Lab** (untuk Pendidikan Bahasa Inggris)
- **Writing Lab** — skor 0–9 per aspek (task, coherence, lexical, grammar), koreksi disorot di teks, versi perbaikan
- **Speaking Practice** — rekam jawaban → Whisper (Groq) → skor fluency/grammar/vocabulary/coherence, kata/menit, contoh jawaban lebih baik
- **Vocabulary Bank** — arti, IPA, contoh, sinonim terisi otomatis; pelafalan lewat suara browser; bisa diambil dari materi
- **Alat Cepat** — terjemah akademik ID↔EN, cek grammar, parafrase, jelaskan grammar/idiom

**Kuliah & PPL**
- **Bantuan Tugas** — mode Pemandu / Penjelasan lengkap / Periksa jawaban
- **Modul Ajar** — modul ajar Kurikulum Merdeka (GBA, PPP, TBLT, PjBL…) untuk microteaching/PPL, unduh .doc / cetak PDF
- **Presentasi** — generate slide, edit, unduh .pptx

Onboarding ala Duolingo (preferensi gaya belajar & bahasa AI), target XP harian, dan streak.

## AI

| Kebutuhan | Penyedia |
| --- | --- |
| Cepat: kuis, flashcard, tutor, tugas, writing, speaking, vocab, alat cepat, modul ajar | **Groq** (`openai/gpt-oss-120b`, STT `whisper-large-v3-turbo`) |
| Berat: ringkasan materi, prediksi soal, presentasi | **Nous** (`deepseek/deepseek-v4.1-flash`) |
| OCR dokumen & gambar | **Mistral OCR** |

Jika satu penyedia gagal, otomatis dicoba di penyedia lain.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MongoDB (Mongoose) · Groq · Nous Portal · Mistral OCR · pptxgenjs

Data disimpan lokal: database di `./data/db`, file upload di `./storage/uploads`.

## Menjalankan

```bash
npm install
cp .env.example .env.local     # isi NOUS_API_KEY dan AUTH_SECRET
npm run setup:db               # (Windows, sekali saja) unduh MongoDB portable ke ./.local
npm run db                     # terminal 1: jalankan MongoDB
npm run dev                    # terminal 2: jalankan web → http://localhost:3000
```

Jika MongoDB sudah terpasang di sistem, lewati `setup:db` — `npm run db` akan memakai `mongod` dari PATH.

## Konfigurasi (`.env.local`)

| Variabel | Keterangan |
| --- | --- |
| `MONGODB_URI` | default `mongodb://127.0.0.1:27017/mahasiswa_app` |
| `NOUS_API_KEY` | API key Nous Portal (`sk-nous-…`) |
| `AI_BASE_URL` | `https://inference-api.nousresearch.com/v1` |
| `AI_MODEL` | mis. `deepseek/deepseek-v4.1-flash` (lihat `GET /v1/models`) |
| `GROQ_API_KEY` | API key Groq (fitur cepat & speaking) |
| `GROQ_MODEL` | default `openai/gpt-oss-120b` |
| `GROQ_STT_MODEL` | default `whisper-large-v3-turbo` |
| `MISTRAL_API_KEY` | API key Mistral untuk OCR dokumen & gambar |
| `MISTRAL_OCR_MODEL` | default `mistral-ocr-latest` |
| `AUTH_SECRET` | string acak panjang untuk menandatangani sesi |

## Struktur

```
src/app/(auth)        login, register
src/app/(app)         dashboard, materi, kuis, flashcard, tutor, writing, speaking, vocab, alat, tugas, modul-ajar, presentasi
src/app/api           route handler (upload, AI generate, chat stream, dll.)
src/lib               ai.ts (Groq/Nous + fallback), study.ts, english.ts (English Lab), extract.ts (OCR), srs.ts, xp.ts, auth.ts
src/models            skema Mongoose
```
