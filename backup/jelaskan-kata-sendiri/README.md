# "Jelaskan dengan kata-katamu" (cadangan, 2026-10-12)

Kartu di akhir tiap bab (`/materi/[id]/bab/[n]`): mahasiswa menutup catatan lalu menulis ulang isi bab dengan
bahasanya sendiri (Teknik Feynman). AI membandingkan dengan catatan bab (`explainFeedback` di `study.ts`,
DeepSeek `think`), memberi nilai 0–100 + "Sudah tepat / Yang terlewat / Perlu diluruskan" + pertanyaan lanjutan.
Nilai ≥ 60 memberi `XP.explain` (3) sekali per bab via `Material.explainedChapters`; event `jelaskan` di `track`.

Kenapa dihapus: pemilik menilai penjelasannya "terlalu generik" dan minta kartunya dihapus.
(Paragraf deskripsi di bawah judul sudah sempat dihapus lebih dulu, jadi salinan `ExplainBack.tsx.txt`
di sini versi tanpa paragraf itu.)

File disalin dengan akhiran `.txt` di jalur aslinya. Data lama di MongoDB (`Material.explainedChapters`)
tidak dihapus; kejadian `jelaskan` lama tetap terbaca di /admin dengan label "(lama)".

Cara mengembalikan: salin file ke jalur aslinya tanpa `.txt`, lalu pasang lagi bagian yang dilepas dari:
`src/lib/study.ts` (`ExplainSchema`, `explainFeedback`), `src/lib/xp.ts` (`XP.explain`),
`src/models/Material.ts` (`explainedChapters`), `src/app/api/materials/[id]/chapters/route.ts` (remap
`explainedChapters` saat bab diurut ulang), `src/app/(app)/materi/[id]/bab/[n]/page.tsx` (render `<ExplainBack>`),
`src/app/(app)/profil/page.tsx` (statistik "Bab dijelaskan"), `src/app/(admin)/admin/pengguna/[id]/page.tsx`
(Kpi "Bab dijelaskan"), `src/lib/admin-stats.ts` (label & grup kejadian), `src/lib/help.ts`, `src/lib/guides.ts`.
