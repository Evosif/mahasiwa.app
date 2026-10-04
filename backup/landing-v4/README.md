# Landing page v4 (cadangan, 2026-10-04)

Hero sebelum dirombak: maskot pose `read` (berdiri, 225px) di atas tumpukan punggung buku, ukuran tetap per breakpoint,
dan hero tidak mengisi layar, sehingga judul bagian berikutnya ("Baca berkali-kali, tetap nggak paham?") terpotong di
tepi bawah layar pertama.

Kenapa diubah: pemilik menunjuk layar pertama ("baca berkali kali kelihatan"), minta landing lebih rapi "seperti startup",
dan mengizinkan maskot khusus landing.

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` dan `src/components/landing/Mocks.tsx.txt` ke
`src/components/landing/Mocks.tsx` (tanpa `.txt`). Pose `sit` di `src/components/Mascot.tsx` dan animasinya di
`globals.css` (`.mascot-sit`, `.mascot-sole`, `mascot-peruse`, `mascot-kick`) boleh dibiarkan; tidak dipakai di tempat lain.
