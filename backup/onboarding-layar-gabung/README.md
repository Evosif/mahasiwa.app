# backup/onboarding-layar-gabung — layar gabungan Kenalan (2026-10-09 → 2026-10-10)

Versi Kenalan yang menggabungkan pasangan pertanyaan berhubungan ke satu layar
(jenjang+semester = `level`, target harian+waktu belajar = `daily`, gaya penjelasan+gaya
bahasa = `styles`), plus pemetaan kunci layar lama (`LEGACY_STEP`, `mergedTimeline`) untuk
dasbor admin. Dideploy 2026-10-10 pagi, ditolak pemilik di hari yang sama:
"desain onboarding nya jelek … masa jadi satu, misal pilih sarjana saya harus scroll semester".

Kembalikan dengan menimpa file aslinya dari berkas .txt di folder ini:
- `Onboarding.tsx.txt` → `src/app/onboarding/Onboarding.tsx`
- `onboarding-draft.ts.txt` → `src/lib/onboarding-draft.ts`
- `admin-guests.ts.txt` → `src/lib/admin-guests.ts`
- `page.tsx.txt` → `src/app/(admin)/admin/onboarding/page.tsx`
- `onboarding.md.txt` → `.claude/rules/onboarding.md`

Data tamu era gabungan tetap aman dibaca aliran lama: kunci layarnya (`level`, `daily`,
`styles`) memang ada juga di aliran terpisah; jawaban semester/waktu/bahasa tersimpan di
field jawaban yang sama.
