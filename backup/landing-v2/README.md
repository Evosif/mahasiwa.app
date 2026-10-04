# Landing page v2 (cadangan, 2026-10-02)

Landing 2026-09-29: lencana "Teman belajar AI untuk semua jurusan" di atas judul, sapuan stabilo di kata "Pahami",
cahaya oranye-kuning blur di belakang hero, daftar centang di bawah tombol, tiruan halaman materi Elastisitas di panggung
oranye dengan dua kartu kecil melayang (Kuis 9/10, Streak 7 hari), bagian keluhan → jawaban (4 kartu), label kecil
kapital di atas tiap judul bagian, header bergaris bawah.

Kenapa diganti: pemilik menilai "masih slop" dan minta header tanpa garis yang berubah jadi pil kaca saat digulir.

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` dan `src/components/landing/Mocks.tsx.txt` ke
`src/components/landing/Mocks.tsx` (tanpa `.txt`), lalu tempel isi `landing.css.txt` ke bagian "Landing page" di
`src/app/globals.css`. `LandingNav.tsx` boleh dihapus setelah itu.
