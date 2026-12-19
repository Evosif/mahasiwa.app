# Landing page v8 (cadangan, 2026-12-19)

Hero "buku pop-up" (Maha v7 muncul dari buku terbuka, rig adegan `book`, benda belajar terbang keluar dari buku),
judul Rubik, pita format bergaris atas-bawah, empat bagian fitur selang-seling dengan ilustrasi `Scenes.tsx`, dan
"Siap UTS & UAS" sebagai blok jingga bertepi awan bergerigi berlapis (`Clouds.tsx`).

Kenapa diubah: pemilik menilai versi ini jelek, "terlalu fokus improve yang lama" dan mengabaikan referensi lain
(terlalu fokus ke Duolingo); garis di antara bagian (pita format bergaris) "terlalu sama dengan Duolingo".
Penggantinya (v9) bergaya poster: panel warna solid besar dengan Maha raksasa, tulisan kapital tebal, pil, dan ubin
bento.

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` dan ketiga file di `src/components/landing/`
(tanpa `.txt`), lalu kembalikan aturan CSS `.hero-fly` dari commit `e0ad91b` di `src/app/globals.css`.
`SceneParts.tsx` dan adegan rig `book` masih ada di kode.
