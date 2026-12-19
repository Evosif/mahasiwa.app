# Penutup landing v9 lama (cadangan, 2026-12-19)

Cekungan jingga di tepi atas blok kaki halaman dengan Maha v7 berdiri di dalamnya dan benda belajar melayang di
sekitarnya (`ClosingScene` di `Art.tsx`). Pemilik menyukainya, tapi bentuknya "sama banget persis" dengan penutup
Duolingo. Diganti `ShelfScene.tsx`: panel jingga membulat seperti panel poster, Maha mengintip dari tepi atasnya,
benda belajar berdiri di tepi seperti di rak.

Cara mengembalikan: tempel isi `ClosingScene.tsx.txt` ke `src/components/landing/Art.tsx` (impor `MahaFlat`), lalu
di `src/app/page.tsx` ganti pembungkus panel + `ShelfScene` dengan `<ClosingScene />` diikuti
`<div className="relative -mt-0.5 bg-primary text-on-primary">` berisi `<footer>` (lihat commit sebelum penggantian).
