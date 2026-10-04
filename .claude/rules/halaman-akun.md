---
paths:
  - "src/app/**/leaderboard/**"
  - "src/app/**/level/**"
  - "src/app/**/profil/**"
  - "src/app/**/mata-kuliah/**"
  - "src/app/**/cari/**"
  - "src/lib/levels.ts"
  - "src/lib/courses.ts"
---

# Leaderboard, Level, Profil, Mata Kuliah & Cari

> Dipindahkan dari `AGENTS.md` (2026-09-30); aturan umum proyek tetap di sana.

- **Leaderboard** (`/leaderboard`, 2026-09-28): halaman 1 = **podium tiga besar** (#2 kiri, #1 tengah bermahkota, #3 kanan; cincin medali; kampus pakai singkatan), peringkat 4+ = baris ringkas tanpa mahkota. Kartu "Peringkatmu"/"Kampusmu" = ringkasan (#peringkat, "N XP lagi untuk menyalip X" + bilah), bukan salinan baris, dan **disembunyikan bila kamu di podium** (pemilik: "kaya ketimpa").
- **Level** (`/level`, 2026-09-29; pemilik: "jangan hanya pelajar rajin"): tiap Level 1–20 punya gelar sendiri (Mahasiswa Baru → Legenda Kampus), dikelompokkan 5 tahap Mulai/Rutin/Paham/Unggul/Puncak dengan ikon & warna tahap; di atas Level 20 gelar tetap Legenda Kampus. Satu sumber di `src/lib/levels.ts` (`TIERS`, `LEVEL_LADDER`, `levelFromXp`; XP level n = 50·(n−1)², `xp.ts` hanya meneruskan). Halaman: level sekarang + gelar berikutnya, daftar semua level per tahap, "Cara dapat XP" dari konstanta `XP`. Dibuka dari kartu Level Dashboard (ikon = ikon tahap, "Berikutnya: …") dan chip level Profil.
- **Profil** (`/profil`, 2026-09-28): kartu identitas + bilah progres level, lalu **Statistik Belajar** 8 ubin (Streak + rekor, Total XP + 7 hari, Peringkat total, Hari aktif, Materi + bab dibaca, Kuis + rata-rata, Kartu dikuasai, Bab dijelaskan [Jelaskan dengan kata-katamu]; rekor streak lewat `bestStreak` di `xp.ts`). Kolom Kampus (`CampusField`, juga di onboarding) yang sudah dipilih tampil sebagai kartu kampus + "Ganti", bukan kolom cari.
- **Cari di catatan** (`/cari?q=`): cari konsep di isi semua catatan & istilah (bukan hanya judul) → bab + kalimatnya (`sentenceAround` di `chapters.ts`, sorotan `src/components/Highlight.tsx`). Pintu masuk: kolom "Cari materi atau konsep…" di Dashboard (Enter atau tautan "Cari … di isi semua catatan").
- **Tanggal ujian mata kuliah** (`Course.examDate/examLabel`, `PUT /api/courses/[id]/exam`, `ExamDate.tsx` di detail mata kuliah; `upcomingExams`/`daysUntil`/`countdown` di `src/lib/courses.ts`): pil "UTS Ekonomi · 5 hari lagi" di Dashboard (bila ≤ 30 hari) dan di detail mata kuliah.
- **Mata Kuliah** (`/mata-kuliah`) meniru pelajarin.ai: tombol "Tambah", kolom cari, kartu (ikon folder `FolderIcon`, ubah nama ✏️ & hapus 🗑️, jumlah materi), paginasi. Detail `/mata-kuliah/[id]`: judul + "N materi · M ujian", bagian **Materi** & **Ujian** (prediksi). Pakai kata "materi", bukan "catatan" (catatan = isi bab yang ditulis AI). Model `Course`; materi & prediksi terhubung lewat nama di `subject` (dibandingkan tanpa beda huruf besar/kecil, `SAME_NAME`). Ganti nama ikut mengubah `subject`; hapus hanya melepas materi (tidak menghapusnya). Helper di `src/lib/courses.ts`.
