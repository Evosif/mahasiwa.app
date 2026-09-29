# Simulasi Ujian (cadangan, 2026-09-29)

Ujian latihan bertimer per mata kuliah dari catatan beberapa materi: pilihan ganda + esai, tanpa umpan balik
selama ujian, kisi nomor + Ragu-ragu, simpan otomatis, esai dinilai AI dengan contoh jawaban A, perkiraan nilai huruf,
analisis keyakinan & waktu, bab lemah, soal salah → Flashcards. Halaman `/ujian/simulasi/[id]`, API `/api/simulations`.

Kenapa dihapus: pemilik menilai "useless".

File disalin dengan akhiran `.txt` di jalur aslinya. `src/lib/study.ts.txt`, `src/app/(app)/ujian/page.tsx.txt`, dan
`src/app/(app)/mata-kuliah/[id]/page.tsx.txt` adalah versi lengkap saat fitur masih ada. Data lama di MongoDB
(koleksi `simulations`) tidak dihapus; hapus akun tetap membersihkannya.

Cara mengembalikan: salin file ke jalur aslinya tanpa `.txt`, lalu pasang lagi bagian yang dilepas dari:
`src/lib/study.ts` (`examEssays`, `gradeExamEssay`, `export mapLimit`, bab lemah simulasi di `userProfilePrompt`),
`src/lib/api.ts` (`simulations` di `AI_ROUTE`), `src/lib/xp.ts` (`XP.simulation`), `src/lib/account.ts`,
`src/app/api/courses/[id]/route.ts` (hapus simulasi saat mata kuliah dihapus), `src/lib/admin-stats.ts`,
`src/lib/usage.ts` (`sectionOf` → "simulasi"), `src/app/(admin)/admin/fitur/page.tsx`, `src/app/(legal)/privasi/page.tsx`,
dan prop `labelClassName` di `src/components/ScoreRing.tsx`.
