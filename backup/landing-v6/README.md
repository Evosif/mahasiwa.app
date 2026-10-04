# Landing page v6 (cadangan, 2026-10-04)

Hero di tengah: maskot `sit` kecil di atas judul 44px, tombol berdampingan, lalu `HeroPreview` (bingkai abu berisi baris
materi "Pengantar Ekonomi" + tiga kartu Catatan | Kuis | Flashcards). Di bawahnya: Cara kerja 3 kolom dengan tiruan
(`StepUpload`/`StepProcess`/`StepLearn`), etalase `Showcase`, Siap UTS/UAS dengan `ExamMock`, Semua jurusan dengan
`OnboardingMock`, FAQ, CTA, kaki halaman.

Kenapa diubah: pemilik menilai versi ini "di desktop sangat jelek, apalagi card Pengantar Ekonomi itu jelek sekali" dan
minta landing "jadi startup seperti Duolingo" (mengirim tangkapan layar halaman depan Duolingo). Penggantinya: hero
ilustrasi kiri + judul & tombol bertumpuk di kanan, pita format, dan bagian selang-seling berjudul oranye dengan ilustrasi
maskot (`src/components/landing/Art.tsx`). FAQ, CTA, header, dan kaki halaman tidak diubah.

`Showcase.tsx.txt` (etalase fitur interaktif 6 tab: Catatan, Mind Map, Jelaskan, Flashcards, Kuis, Tanya AI) ikut dicadangkan
di sini: di versi Duolingo ia sempat dipertahankan di pita abu, lalu dihapus karena pemilik menilainya "beda sendiri"
(keadaan itu ada di commit `19ec7ef`).

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx`, lalu `Mocks.tsx.txt` dan `Showcase.tsx.txt` ke
`src/components/landing/` (tanpa `.txt`). `Art.tsx` dan ukuran maskot `fill` boleh dibiarkan atau dihapus.
