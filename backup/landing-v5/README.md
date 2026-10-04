# Landing page v5 (cadangan, 2026-10-04)

Hero kiri-kanan setinggi satu layar: judul di kiri, di kanan `HeroScene` (maskot pose `sit` di atas tumpukan punggung
buku berbagai jurusan, lingkaran `primary-soft`, gelembung "Ooh, ternyata gitu!").

Kenapa diubah: pemilik menilai versi judul 54px + adegan 470px "kebesaran, ambil size banget, kaya PPT"; setelah
dikecilkan (judul 42px dua baris + adegan 380px, yaitu isi cadangan ini) "masih jelek". Dari tiga pilihan tata letak,
pemilik memilih hero di tengah dengan tiruan tampilan aplikasi di bawahnya (`HeroPreview`).

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` dan `src/components/landing/Mocks.tsx.txt` ke
`src/components/landing/Mocks.tsx` (tanpa `.txt`). Ukuran versi besar: judul `sm:text-[46px] lg:text-[54px]`, kolom
`lg:grid-cols-[1.05fr_0.95fr]`, adegan `sm:max-w-[440px]` dan batas atas `clamp(...)` 470px, gelembung
`sm:right-0 sm:top-[2%] sm:px-4 sm:py-2.5 sm:text-[16px]`.
