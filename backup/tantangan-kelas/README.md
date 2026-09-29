# Tantangan kelas (cadangan, 2026-09-28)

Versi terakhir fitur Duel sebelum dihapus seluruhnya: satu tautan tantangan (`/tantang/<kode>`) untuk grup WA
kelas, soal AI dari bab materi, bisa dimainkan tamu tanpa akun (cookie `mhs_tamu`, skor pindah ke akun saat
daftar/masuk), rival berupa rekaman skor, papan skor, pratinjau WhatsApp, dan dasbor admin `/admin/duel`.
Versi sebelumnya (Duel Ranked + Duel 1vs1) ada di `backup/duel-ranked/`.

Kenapa dihapus: pemilik ingin fokus dulu ke platform belajar/produktif mahasiswa.

File disalin dengan akhiran `.txt` di jalur aslinya. `src/lib/api.ts.txt` & `src/proxy.ts.txt` adalah versi
lengkap saat fitur masih ada (berisi `withActor` dan aturan `/tantang/`). Data lama di MongoDB (koleksi `duels`)
tidak dihapus.

Cara mengembalikan: salin file ke jalur aslinya tanpa `.txt`, lalu pasang lagi bagian yang dilepas dari:
`src/lib/nav.ts` (menu Tantangan & admin), `src/lib/xp.ts` (`duelWin/duelDraw/duelPlay`, `DAILY_DUEL_XP`),
`src/app/api/auth/login|register/route.ts` (`claimGuest`), `src/app/(app)/dashboard/page.tsx` (pil tantangan),
`src/app/(app)/profil/page.tsx` (ubin Tantangan), `src/app/(app)/materi/[id]/kuis/[quizId]/` (kartu "Tantang teman"),
`src/lib/admin-stats.ts`, `src/lib/usage.ts`, `src/app/(admin)/admin/fitur/page.tsx`,
`src/app/(admin)/admin/pengguna/[id]/page.tsx`, dan pose maskot `champion`/`duel-lose`/`shrug`
(`src/components/Mascot.tsx` + CSS-nya di `globals.css`; salinannya ada di folder ini).
