# Landing page v7 (cadangan, 2026-12-19)

Versi "gaya Duolingo" dengan maskot lama (v6, `src/components/Mascot.tsx`): hero ilustrasi `Art name="hero"` (maskot
`sit` di atas buku) + judul Quicksand & dua tombol bertumpuk, pita format, empat bagian `Feature` berlatar putih dengan
adegan `Art` (`notes` = `laptop`, `active` = `cards`, `exam` = `present`, `personal` = `note`), FAQ, ajakan terakhir,
`ClosingScene` dengan maskot lama `greet` di cekungan jingga, dan kaki halaman jingga.

Kenapa diubah: pemilik minta landing di-redesign memakai Maha v7 dengan animasi/rig baru, referensi gambar Duolingo
(langit dengan lapisan awan bergerigi ke blok warna solid) & halaman recap (blok warna bersambung awan, kartu
berserakan), judul memakai font tebal ala Duolingo (bukan Quicksand yang bulat penuh), dan "jangan banyak promise"
(teks berjanji waktu/hasil terasa seperti situs penipuan).

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` dan `src/components/landing/Art.tsx.txt` ke
`src/components/landing/Art.tsx` (tanpa `.txt`). `HeroScene.tsx`, `Scenes.tsx`, `SceneParts.tsx`, dan `Clouds.tsx`
boleh dibiarkan atau dihapus.
