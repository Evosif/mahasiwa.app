# Duel Ranked + Duel 1vs1 (cadangan, 2026-09-28)

Versi Duel sebelum dirombak jadi **Tantangan kelas** (satu tautan untuk satu kelas, bisa dimainkan tanpa akun).
Isinya: Duel Ranked (bank soal umum 15 kategori, rekaman lawan/Bot Maskot, Poin Rank per musim bulanan, tier
Maba → Profesor), Duel Teman 1vs1 (tautan, "Tantangan terbuka", tantang langsung dari Leaderboard), dan
"Kampus Terkuat".

Kenapa dihapus: Ranked memakai soal pengetahuan umum (tidak membantu memahami materi kuliah), butuh banyak pemain
supaya tidak terasa sepi (tanpa pemain lawannya selalu bot), dan bank soalnya terus memakai AI. Duel teman antar
kampus tidak adil karena soal berasal dari materi penantang.

Semua file disalin apa adanya dengan akhiran `.txt` (supaya tidak ikut dikompilasi), di jalur yang sama dengan
aslinya. Data lama di MongoDB (`duelratings`, `duelquestions`, duel `mode: "ranked"`) sengaja tidak dihapus.

Cara mengembalikan: salin tiap file ke jalur aslinya tanpa `.txt` (menimpa versi baru), lalu cek ulang
`src/lib/nav.ts`, `src/lib/admin-stats.ts`, `src/app/(admin)/admin/page.tsx`, `src/app/(admin)/admin/laporan/page.tsx`,
dan `src/app/(admin)/admin/fitur/page.tsx` yang ikut diubah saat perombakan.
