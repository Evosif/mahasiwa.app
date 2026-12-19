/**
 * Isi Pusat Bantuan (/bantuan). Artikel ditulis dalam Markdown sederhana:
 * - `## Subjudul`, daftar bernomor (tampil sebagai langkah), tabel, **tebal** untuk nama tombol/menu.
 * - `> ...` = kotak tips; `> **Penting:** ...` = kotak peringatan.
 * - Tautan diawali "/" dibuka di tab yang sama (mis. [Profil](/profil)).
 * Setiap mengubah/menambah/menghapus fitur, perbarui artikel yang membahasnya supaya tidak menyesatkan.
 */

export type HelpCategory = { id: string; title: string; desc: string };
export type HelpArticle = { slug: string; category: string; title: string; desc: string; keywords?: string; body: string };

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: "memulai", title: "Memulai", desc: "Baru di mahasiswa.app? Semua yang kamu butuhkan untuk mulai belajar." },
  { id: "materi", title: "Materi & Catatan", desc: "Ubah dokumen, foto, video YouTube, dan teks jadi catatan per bab." },
  { id: "memahami", title: "Memahami Materi", desc: "Chat AI, Mind Map, Istilah, dan cara mengecek pemahamanmu sendiri." },
  { id: "latihan", title: "Latihan & Ujian", desc: "Flashcards, kuis, latihan soal esai, dan prediksi soal UTS/UAS." },
  { id: "progres", title: "XP, Streak & Peringkat", desc: "Cara XP dihitung, menjaga streak, dan tampil di Leaderboard." },
  { id: "akun", title: "Akun & Privasi", desc: "Masuk, kata sandi, profil, tampilan, dan data pribadimu." },
  { id: "kendala", title: "Mengatasi Kendala", desc: "Materi gagal diproses, isi catatan keliru, atau batas AI tercapai." },
];

export const HELP_ARTICLES: HelpArticle[] = [
  // ---------- Memulai ----------
  {
    slug: "apa-itu-mahasiswa-app",
    category: "memulai",
    title: "Apa itu mahasiswa.app?",
    desc: "Gambaran singkat platform belajar AI ini dan apa saja yang bisa kamu lakukan di dalamnya.",
    keywords: "tentang aplikasi gratis harga biaya bayar",
    body: `mahasiswa.app adalah tempat belajar berbasis AI untuk mahasiswa **semua jurusan**. Kamu mengunggah materi kuliah, lalu AI menyusunnya jadi catatan per bab yang mudah dipahami, lengkap dengan alat untuk berlatih.

## Yang bisa kamu lakukan
- **Catatan per bab** dari PDF, Word, PowerPoint, foto, video YouTube, atau teks.
- **Memahami materi** lewat Chat AI, Mind Map, dan daftar Istilah.
- **Berlatih** dengan Flashcards, Kuis, Latihan Soal Ujian, dan Ringkasan Kilat.
- **Prediksi soal ujian** dari soal UTS/UAS tahun lalu lewat menu **Ujian**.
- **Menjaga semangat** dengan XP, streak, Leaderboard, dan Timer Fokus.

## Apakah gratis?
Ya. Kamu bisa mendaftar dan memakai semua fitur tanpa kartu kredit. Supaya layanan tetap lancar untuk semua orang, ada batas wajar pemakaian AI per menit dan per hari (lihat [Pesan "Terlalu cepat" atau batas harian](/bantuan/batas-ai)).

> Tujuan utamanya adalah membuatmu **paham**, bukan sekadar hafal. Karena itu banyak fitur mengajakmu aktif: menjawab dan menguji diri.`,
  },
  {
    slug: "membuat-akun",
    category: "memulai",
    title: "Membuat akun",
    desc: "Daftar dengan Google atau email, lalu jawab beberapa pertanyaan singkat supaya AI mengenal cara belajarmu.",
    keywords: "daftar register sign up registrasi onboarding kenalan google gmail",
    body: `## Langkah mendaftar
1. Klik **Daftar Gratis** di halaman depan.
2. Klik **Lanjutkan dengan Google**, atau isi **email**, **kata sandi** (minimal 8 karakter), dan **ulangi kata sandi** lalu klik **Daftar Gratis**. Dengan mendaftar, kamu menyetujui Ketentuan Layanan dan Kebijakan Privasi.
3. Jawab pertanyaan **kenalan singkat**: nama panggilan, kampus, jenjang, bidang, tujuan belajar, bentuk soal ujian di kampusmu, dan gaya penjelasan yang kamu suka. Beberapa pertanyaan bisa dilewati.
4. Selesai. Kamu langsung masuk ke Dashboard.

> Sudah punya akun? Klik **Masuk**.

> Datang dari tautan [Kenalan](/onboarding)? Di sana urutannya terbalik: kamu menjawab pertanyaan dulu tanpa akun (jawabanmu disimpan sementara di perangkat ini), lalu membuat akun di layar terakhir.

## Kenapa ada pertanyaan kenalan?
Jawabanmu dipakai AI seperti dosen yang mengenal muridnya: panjang catatan menyesuaikan waktu belajarmu, soal latihan dibuat mirip bentuk ujian di kampusmu, dan contoh disesuaikan dengan bidangmu. Semua fitur tetap terbuka untuk semua jurusan.

> Jawabannya bisa kamu ubah kapan saja di [Profil](/profil).`,
  },
  {
    slug: "materi-pertama",
    category: "memulai",
    title: "Membuat materi pertama",
    desc: "Unggah materi kuliah dan dapatkan catatan per bab, flashcard, dan kuis dalam hitungan menit.",
    keywords: "upload unggah materi baru tambah catatan pertama",
    body: `## Langkah membuat materi
1. Di [Dashboard](/dashboard), klik **Materi Baru**.
2. Ketuk salah satu kartu sumbernya: **File** (dokumen dan foto sekaligus, bisa sampai 5 file yang digabung jadi satu materi), **YouTube** (tempel tautan videonya), atau **Teks** (tempel teks minimal 100 karakter).
3. Pilih mata kuliahnya lewat chip. Biasanya sudah terisi otomatis (dari mata kuliah yang sedang dibuka atau yang terakhir kamu pakai) dan masih bisa diubah nanti.
4. Klik **Buat Catatan**. AI menyusun bab lalu menulis catatan tiap bab. Judul materi dibuat otomatis dari isinya.

Setelah selesai, halaman materi menampilkan daftar **Bab** dan menu belajar: Mind Map, Istilah, Chat, Flashcards, Kuis, Soal Ujian, Ringkasan Kilat, dan Dokumen.

> Belum punya materi? Klik **Coba materi contoh** di Dashboard. Materi tentang cara belajar efektif langsung dibuat, jadi kamu bisa mencoba semua fitur dulu.`,
  },
  {
    slug: "alur-belajar",
    category: "memulai",
    title: "Cara belajar yang disarankan",
    desc: "Urutan belajar dari membaca bab sampai siap ujian, supaya paham, bukan sekadar hafal.",
    keywords: "tips metode belajar efektif urutan panduan strategi",
    body: `Fitur di mahasiswa.app disusun mengikuti cara belajar yang terbukti efektif. Urutan yang kami sarankan:

1. **Lihat gambaran besar.** Buka Mind Map tab **Ringkasan** untuk melihat isi semua bab dalam satu peta.
2. **Baca satu bab.** Bab ditandai selesai otomatis setelah kamu membacanya sampai akhir.
3. **Pastikan paham.** Bagian yang masih bingung, tanyakan ke Chat AI.
4. **Uji diri tanpa melihat catatan.** Kerjakan Kuis atau Latihan Soal Ujian. Mengingat tanpa melihat jauh lebih menempel daripada membaca ulang.
5. **Ulang secara berjarak.** Buka Flashcards setiap hari; kartu muncul lagi tepat sebelum kamu lupa.
6. **Menjelang ujian,** baca Ringkasan Kilat dan kerjakan ulang soal yang pernah salah.

> Sedikit tapi rutin lebih baik daripada belajar semalam suntuk. 20 menit sehari sudah cukup untuk menjaga streak dan ingatanmu.`,
  },
  {
    slug: "pasang-di-hp",
    category: "memulai",
    title: "Memasang di layar utama HP",
    desc: "Buka mahasiswa.app seperti aplikasi, langsung dari layar utama HP atau laptop.",
    keywords: "aplikasi mobile android iphone ios install instal pwa layar utama home screen",
    body: `mahasiswa.app bisa dipasang di layar utama tanpa lewat Play Store atau App Store. Setelah dipasang, ia terbuka di jendela sendiri seperti aplikasi biasa.

## Android (Chrome)
1. Buka mahasiswa.app di Chrome.
2. Ketuk menu **⋮** di kanan atas.
3. Pilih **Tambahkan ke layar utama** atau **Instal aplikasi**.

## iPhone & iPad (Safari)
1. Buka mahasiswa.app di Safari.
2. Ketuk tombol **Bagikan** (kotak dengan panah ke atas).
3. Pilih **Tambahkan ke Layar Utama**, lalu **Tambah**.

## Laptop (Chrome atau Edge)
Klik ikon instal di ujung kanan kolom alamat, lalu **Instal**.

> **Penting:** mahasiswa.app tetap membutuhkan koneksi internet. Mode offline belum tersedia.`,
  },
  {
    slug: "apakah-curang",
    category: "memulai",
    title: "Apakah belajar dengan AI itu curang?",
    desc: "Kenapa mahasiswa.app adalah alat bantu belajar, bukan jalan pintas, dan cara memakainya dengan jujur.",
    keywords: "curang joki etika plagiat dosen boleh",
    body: `Tidak, selama AI dipakai untuk **memahami** materimu sendiri, bukan untuk mengerjakan tugas atas namamu.

mahasiswa.app sengaja dibuat sebagai tutor, bukan joki:
- Catatan dibuat dari materi yang **kamu** unggah, untuk kamu pelajari.
- Latihan soal memintamu **menjawab sendiri** dulu. Kunci jawaban baru dibuka setelah kamu mencoba, dengan bantuan bertahap (petunjuk, lalu kerangka).
- Tidak ada fitur untuk membuat esai atau tugas yang siap dikumpulkan.

## Cara memakai AI dengan jujur
- Jadikan catatan AI titik awal, lalu cocokkan dengan slide atau buku dosenmu.
- Jangan menyalin jawaban AI ke tugas atau ujian. Ikuti aturan kampus dan dosenmu tentang pemakaian AI.
- AI bisa keliru. Bila menemukan kesalahan, [laporkan](/bantuan/catatan-keliru) supaya bisa diperbaiki.

> Ujiannya tetap kamu yang mengerjakan. Justru karena itu, yang penting adalah benar-benar paham.`,
  },

  // ---------- Materi & Catatan ----------
  {
    slug: "format-file",
    category: "materi",
    title: "Format file yang didukung",
    desc: "Jenis file yang bisa diunggah, batas ukurannya, dan cara menggabungkan beberapa file jadi satu materi.",
    keywords: "pdf docx word pptx powerpoint ppt txt jpg png foto scan ukuran batas mb upload",
    body: `| Sumber | Format | Catatan |
| --- | --- | --- |
| File (dokumen) | PDF, DOCX (Word), PPTX (PowerPoint), TXT, MD | PDF hasil scan juga bisa dibaca |
| File (foto catatan) | JPG, PNG, WEBP, AVIF | Foto papan tulis atau tulisan tangan yang jelas |
| YouTube | Tautan video | Video harus punya subtitle |
| Teks | Teks biasa | Minimal 100 karakter |

## Batas ukuran
- Maksimal **100 MB per file**.
- Maksimal **5 file** untuk satu materi. Semua file digabung jadi **satu** catatan, cocok untuk slide yang terpecah beberapa file.
- Di menu **Ujian** (prediksi soal), kamu bisa mengunggah sampai 10 file soal lama.

## Supaya hasilnya bagus
- Pakai file asli dari dosen bila ada, bukan foto layar.
- Untuk foto, pastikan terang, tidak miring, dan tulisannya terbaca.
- Format lama seperti **.doc** atau **.ppt** belum didukung. Simpan ulang sebagai .docx/.pptx atau PDF terlebih dahulu.

> File aslinya tetap bisa kamu buka lagi di menu **Dokumen** pada halaman materi.`,
  },
  {
    slug: "youtube",
    category: "materi",
    title: "Mengubah video YouTube jadi catatan",
    desc: "Tempel tautan video kuliah, AI menyusun transkripnya jadi catatan per bab.",
    keywords: "youtube video tautan link subtitle transkrip caption",
    body: `## Caranya
1. Klik **Materi Baru**, lalu ketuk kartu **YouTube**.
2. Tempel tautan videonya. Tautan biasa, youtu.be, Shorts, dan siaran ulang (live) bisa dipakai.
3. Pastikan pratinjau videonya benar, lalu klik **Buat Catatan**.

AI mengambil **subtitle** video (subtitle buatan pengunggah diutamakan, lalu subtitle otomatis) dan menyusunnya jadi catatan per bab. Videonya tetap bisa ditonton di menu **Dokumen** bersama transkripnya.

## Video tidak bisa dipakai?
Video tanpa subtitle belum didukung. Beberapa pilihan:
- Cari video lain dengan topik yang sama yang punya subtitle (ikon **CC** di pemutar YouTube).
- Salin transkrip atau catatanmu sendiri, lalu pakai **Tempel Teks**.

> Video privat juga tidak bisa dibaca.`,
  },
  {
    slug: "lama-proses",
    category: "materi",
    title: "Berapa lama catatan dibuat?",
    desc: "Waktu proses normal dan apa yang bisa kamu lakukan sambil menunggu.",
    keywords: "lama lambat menunggu proses loading waktu",
    body: `Biasanya **1–3 menit**, tergantung panjang materi. AI menyusun kerangka bab terlebih dahulu, lalu menulis catatan beberapa bab sekaligus. Progresnya tampil di halaman materi.

## Sambil menunggu
- Kamu boleh membuka halaman lain atau menutup tab. Proses tetap berjalan di server.
- Halaman materi diperbarui otomatis begitu catatan selesai.

## Fitur lain
- **Kuis** dan **Latihan Soal Ujian** biasanya siap dalam beberapa detik sampai sekitar satu menit.
- **Mind Map** tiap bab dibuat saat tab babnya pertama kali dibuka.
- **Ringkasan Kilat** dibuat saat pertama kali dibuka, lalu disimpan.

> Lebih dari 10 menit belum selesai juga? Lihat [Materi gagal diproses](/bantuan/materi-gagal).`,
  },
  {
    slug: "pengaturan-catatan",
    category: "materi",
    title: "Panjang & gaya catatanmu",
    desc: "Catatan menyesuaikan profil belajarmu: ringkas untuk yang waktunya mepet, lebih dalam untuk yang ingin mendalami.",
    keywords: "mode kilat standar lengkap catatan panjang gaya bahasa preferensi",
    body: `Kamu tidak perlu memilih mode saat membuat materi. Panjang dan gaya catatan mengikuti jawaban **Kenalan**-mu, misalnya waktu belajar harian dan cara belajar yang kamu sukai.

- Waktu belajarmu singkat → catatan lebih ringkas, padat ke poin penting.
- Kamu suka penjelasan mendalam → catatan lebih lengkap dengan contoh dan sebab-akibat.

Ingin mengubahnya? Buka [Profil](/profil), tekan **Ubah** di bagian Preferensi Belajar, lalu materi baru berikutnya akan menyesuaikan.`,
  },
  {
    slug: "mengedit-catatan",
    category: "materi",
    title: "Mengedit catatan bab",
    desc: "Ubah isi catatan, susun ulang bab, dan minta AI memperjelas bagian tertentu.",
    keywords: "edit ubah tulis catatan bab editor susun urutan hapus tambah bab revisi",
    body: `Catatan tiap bab bisa kamu ubah seperti dokumen biasa dan **tersimpan otomatis**.

## Mengubah isi bab
- Di laptop, langsung ketik di halaman bab. Toolbar di atas berisi judul, tebal/miring, daftar, tabel, blok kode, dan rumus (**fx**).
- Ketik **/** di awal baris untuk memilih jenis blok dengan cepat.
- Di HP/tablet, ketuk **Ubah catatan** dulu. Saat mengetik, muncul bar alat di atas keyboard.

## Minta bantuan AI untuk sebagian teks
Blok (seleksi) sebuah kalimat atau paragraf, lalu pilih:
- **Tanya AI**: menanyakan bagian itu di panel Chat.
- **Ubah dengan AI**: Perjelas, Sederhanakan, Tambah contoh, Lengkapi, Ringkas, Periksa kebenaran, atau perintahmu sendiri. Kamu bisa memilih mengganti bagian itu atau menyisipkannya di bawah.

Untuk memperbaiki satu bab penuh, pakai **Revisi dengan AI** di akhir catatan bab.

## Menyusun ulang bab
Di halaman materi, klik **Ubah** di kepala daftar Bab. Seret pegangan **⋯** untuk memindah urutan, ketik untuk mengganti judul, atau klik **+ Tambah bab**. Klik **Selesai** bila sudah.`,
  },
  {
    slug: "mata-kuliah",
    category: "materi",
    title: "Mata kuliah & tanggal ujian",
    desc: "Kelompokkan materi per mata kuliah dan pasang hitung mundur menuju ujian.",
    keywords: "mata kuliah matkul folder kelompok tanggal ujian uts uas hitung mundur jadwal",
    body: `Setiap materi masuk ke satu mata kuliah, sehingga materi dan prediksi soal ujianmu tertata rapi.

## Mengelola mata kuliah
- Buka menu [Mata Kuliah](/mata-kuliah) untuk melihat semua mata kuliah beserta jumlah materi, prediksi ujian, dan hitung mundur ujiannya.
- Klik **Tambah Mata Kuliah** untuk membuat mata kuliah baru, ikon pensil untuk mengganti nama, dan ikon hapus untuk menghapusnya.
- Menghapus mata kuliah **tidak** menghapus materinya, hanya melepas pengelompokannya.

## Tanggal ujian
Buka salah satu mata kuliah, lalu pasang tanggal ujiannya (misalnya UTS atau UAS). Hitung mundurnya tampil di kartu dan halaman mata kuliah, dan muncul di Dashboard saat ujian tinggal 30 hari lagi atau kurang.

> Pakai hitung mundur ini untuk membagi materi: satu atau dua bab per hari lebih ringan daripada semua bab di malam terakhir.`,
  },
  {
    slug: "bagikan-ekspor",
    category: "materi",
    title: "Membagikan & mengekspor catatan",
    desc: "Bagikan catatan lewat tautan ke teman sekelas, atau simpan sebagai PDF.",
    keywords: "bagikan share tautan link teman ekspor pdf cetak print unduh download",
    body: `## Membagikan lewat tautan
1. Buka materi, lalu klik ikon **bagikan** di samping judul.
2. Centang bagian yang boleh dilihat: seluruh catatan, bab tertentu, dan/atau Flashcards.
3. Klik **Bagikan tautan**, atau ikon tautan di tiap baris untuk menyalin tautan bagian itu.

Temanmu bisa membaca tanpa akun, tetapi **tidak bisa mengubah** apa pun. Jumlah kunjungannya tampil di popup yang sama. Untuk berhenti membagikan, hapus centangnya.

## Menyimpan sebagai PDF
Di halaman materi, klik **Ekspor PDF**, lalu **Simpan PDF**. Di jendela cetak, pilih tujuan **Simpan sebagai PDF**. Di HP, tombol ekspor ada di halaman tiap bab.

> Mind Map juga bisa diunduh sebagai gambar PNG lewat tombol unduh di halaman Mind Map.`,
  },

  // ---------- Memahami Materi ----------
  {
    slug: "chat-ai",
    category: "memahami",
    title: "Bertanya ke AI tentang materimu",
    desc: "Tanya bagian yang belum jelas. AI menjawab berdasarkan catatan materimu.",
    keywords: "chat tanya ai tutor pertanyaan jelaskan bingung",
    body: `Ada dua tempat untuk bertanya:
- **Menu Chat** di halaman materi: percakapan panjang, tersimpan di riwayat.
- **Tombol Chat AI** oranye di kanan bawah halaman bab: bertanya tanpa meninggalkan catatan.

Pilih **Bab ini** agar AI fokus ke satu bab, atau **Semua bab** untuk pertanyaan yang lintas bab.

## Tips bertanya
- Sebut bagian yang membingungkan: "Kenapa elastisitas di bagian ini bisa negatif?"
- Minta contoh: "Beri contoh kasus nyata dari konsep ini."
- Minta dicek: "Apakah pemahamanku ini benar? …"

Di panel Chat halaman bab, jawaban yang bagus bisa langsung disimpan ke catatan lewat tombol **Tambahkan ke catatan**.

> AI bisa keliru. Untuk hal penting, cocokkan dengan dokumen sumbermu di menu **Dokumen**.`,
  },
  {
    slug: "mind-map",
    category: "memahami",
    title: "Memakai Mind Map",
    desc: "Lihat gambaran besar tiap bab, lalu susun petanya sesuai caramu sendiri.",
    keywords: "mind map peta konsep diagram gambaran besar",
    body: `Mind Map membantumu melihat hubungan antarkonsep sebelum masuk ke rincian.

## Tab
- **Ringkasan**: semua bab dalam satu peta, langsung tampil.
- **Tab per bab**: peta lebih rinci yang dibuat AI dari catatan bab itu. Bila catatannya kamu ubah, muncul tombol **Perbarui mind map**.

## Cara memakai
- **Geser peta**: seret latar (satu jari di HP). **Zoom**: gulir, cubit, atau slider.
- **Klik simpul** untuk melihat penjelasannya. Tombol bulat di tepi simpul menciutkan atau membuka cabangnya.
- **Susun sendiri**: seret simpul ke posisi lain (di HP, tahan sebentar lalu geser). Tombol **↶** mengembalikan susunan awal.
- **Daftar**: tampilan kerangka bertingkat yang nyaman dibaca di HP.
- **Unduh** peta sebagai gambar PNG, atau buka layar penuh.

> Susunan simpul yang kamu atur disimpan di perangkat itu saja.`,
  },
  {
    slug: "istilah",
    category: "memahami",
    title: "Memahami istilah penting",
    desc: "Arti, konteks, dan contoh nyata tiap istilah di materimu.",
    keywords: "istilah kosakata definisi arti glosarium kamus",
    body: `Menu **Istilah** mengumpulkan istilah penting dari catatanmu, dikelompokkan per huruf dan bisa dicari.

Klik **Pahami lebih dalam** pada sebuah istilah untuk melihat:
- kalimat asli di catatanmu yang memakai istilah itu,
- penjelasan sederhana dan contoh nyata,
- kenapa istilah itu penting,
- istilah lain yang sering tertukar dengannya.

Dari sana kamu bisa melompat ke istilah terkait atau langsung ke bab yang membahasnya.

> Fokusnya memahami, bukan menghafal definisi. Coba jelaskan istilahnya dengan kalimatmu sendiri sebelum membaca penjelasan AI.`,
  },
  {
    slug: "cari-konsep",
    category: "memahami",
    title: "Mencari konsep di semua catatan",
    desc: "Temukan bab dan kalimat yang membahas sebuah konsep, di semua materimu.",
    keywords: "cari search temukan konsep kata pencarian",
    body: `Kolom **Cari materi atau konsep…** di [Dashboard](/dashboard) tidak hanya mencari judul, tetapi juga **isi semua catatan** dan istilahmu.

1. Ketik konsep yang ingin dicari, misalnya "inflasi" atau "hukum Ohm".
2. Tekan **Enter**, atau klik **Cari … di isi semua catatan**.
3. Hasilnya menampilkan bab yang membahasnya beserta kalimatnya. Klik untuk langsung membuka bab itu.

> Berguna saat belajar lintas mata kuliah atau mencari ulang bagian yang pernah kamu baca.`,
  },
  {
    slug: "timer-fokus",
    category: "memahami",
    title: "Timer Fokus",
    desc: "Belajar dengan sesi fokus dan istirahat bergantian supaya tidak cepat lelah.",
    keywords: "timer fokus pomodoro istirahat waktu konsentrasi",
    body: `Timer Fokus membagi waktu belajar jadi sesi **fokus** dan **istirahat** bergantian (teknik Pomodoro).

## Cara memakai
- **Laptop**: klik **Timer Fokus** di bagian bawah sidebar.
- **HP/tablet**: buka menu **☰**, lalu pilih **Timer Fokus**.

Pilih durasi: **25/5**, **50/10**, atau **90/15** menit, atau atur sendiri. Durasi awalnya mengikuti jawabanmu di Kenalan tentang waktu belajar per hari dan bebas diubah kapan pun di pengaturan timer. Klik **Mulai**, lalu belajar seperti biasa. Hitung mundurnya terus tampil di sidebar (di HP, sebagai lingkaran kecil di tombol menu). Saat sesi selesai, panel timer terbuka lagi dan mengajakmu istirahat.

> Pengaturan timer disimpan di perangkat yang kamu pakai.`,
  },

  // ---------- Latihan & Ujian ----------
  {
    slug: "flashcards",
    category: "latihan",
    title: "Cara kerja Flashcards",
    desc: "Kartu muncul lagi tepat sebelum kamu lupa, dengan metode pengulangan berjarak.",
    keywords: "flashcard kartu hafalan srs pengulangan berjarak review jatuh tempo anki",
    body: `Flashcards memakai **pengulangan berjarak** (seperti Anki): kartu yang sudah kamu kuasai muncul makin jarang, kartu yang sulit muncul lebih sering.

## Tab di halaman Flashcards
- **Belajar**: klik **Mulai Belajar** untuk mengulang kartu yang **jatuh tempo** hari ini.
- **Semua Kartu**: lihat semua kartu satu per satu, plus statistik Baru, Tertunggak, dan Dikuasai. **Buat Ulang** mengganti semua kartu dengan kartu baru dari AI.
- **Kelola**: tambah kartu sendiri, ubah, atau hapus.

## Menilai ingatanmu
Setelah membalik kartu, jujurlah memilih:

| Tombol | Artinya | Kapan muncul lagi |
| --- | --- | --- |
| **Lupa** | Tidak ingat | ±10 menit lagi |
| **Sulit** | Ingat dengan susah payah | Jarak sedikit lebih panjang |
| **Bisa** | Ingat dengan wajar | Jarak normal |
| **Mudah** | Langsung ingat | Jarak paling panjang |

Jarak pastinya tertulis di bawah tiap tombol. Kartu dianggap **Dikuasai** bila jaraknya sudah 21 hari atau lebih.

Di laptop bisa pakai keyboard: **Spasi** atau **Enter** untuk membalik kartu, lalu **1–4** untuk Lupa, Sulit, Bisa, atau Mudah.

> Soal kuis yang salah bisa dijadikan flashcard lewat langkah **Jadwalkan pengulangan** di hasil kuis.`,
  },
  {
    slug: "kuis",
    category: "latihan",
    title: "Membuat & mengerjakan kuis",
    desc: "Pilih bab, jenis soal, jumlah, dan tingkat kesulitan. Pembahasan muncul langsung tiap soal.",
    keywords: "kuis quiz soal pilihan ganda benar salah isian titik latihan nilai",
    body: `## Membuat kuis
Buka menu **Kuis** di materi, lalu atur:
- **Bab**: semua bab, atau pilih bab tertentu (misalnya yang sudah kamu baca).
- **Jenis soal**: Pilihan Ganda, Benar/Salah, atau Isi Titik-titik.
- **Jumlah**: 5, 10, 15, 20, atau 30 soal.
- **Tingkat**: Mudah, Sedang, atau Sulit.

## Mengerjakan
Jawab lalu klik **Periksa**. Kamu langsung tahu benar atau salah (bilah bawah berubah hijau atau merah), lengkap dengan pembahasan dan tautan ke bab asalnya. Jawaban benar berturut-turut dihitung sebagai **beruntun**, dan rekornya tampil di hasil kuis.

Keluar di tengah kuis? Jawabanmu tersimpan di perangkat ini selama 7 hari. Saat kuis dibuka lagi, pilih **Lanjutkan** atau **Mulai dari awal**. Di laptop bisa pakai keyboard: angka **1–4** atau huruf **A–D**, lalu **Enter**.

Untuk Isi Titik-titik, huruf besar-kecil dan tanda baca tidak dipermasalahkan, dan salah ketik satu huruf dimaafkan untuk jawaban yang panjang.

## Setelah selesai
Hasil kuis menunjukkan nilaimu dan **cara memperbaikinya**: bab mana yang perlu dibaca ulang, tombol **Ulangi soal yang salah**, dan pilihan menjadikan soal salah sebagai flashcard.

> Kerjakan ulang kuis yang sama 1–2 hari kemudian. Mengingat setelah jeda membuat materi lebih menempel.`,
  },
  {
    slug: "soal-ujian",
    category: "latihan",
    title: "Latihan Soal Ujian",
    desc: "Jawab soal esai seperti ujian sungguhan, dengan bantuan bertahap, lalu dinilai AI.",
    keywords: "soal ujian esai essay prediksi latihan uts uas nilai kunci jawaban",
    body: `Menu **Soal Ujian** di halaman materi berisi 8 soal esai yang tersebar ke semua bab, dari soal memahami sampai menganalisis dan menghitung. Tiap soal diberi alasan kenapa soal itu mungkin keluar.

## Cara berlatih
1. Baca soalnya, lalu coba jawab sendiri (minimal 10 kata).
2. Buntu? Buka bantuan **bertahap**: **Petunjuk** → **Kerangka** jawaban → **Kunci** jawaban. Buka seperlunya saja.
3. Klik **Nilai jawabanku**. AI menilai **gagasanmu**, bukan kemiripan kata, lalu memberi nilai, bagian yang sudah dan belum dibahas, serta saran seperti dosen.

Jawaban dengan nilai 60 ke atas memberi XP (sekali per soal). Klik **Buat ulang soal** untuk set soal baru.

> Menjawab dulu sebelum melihat kunci terasa lebih berat, tetapi itulah yang membuatmu siap ujian.`,
  },
  {
    slug: "prediksi-ujian",
    category: "latihan",
    title: "Prediksi soal dari ujian tahun lalu",
    desc: "Unggah soal UTS/UAS lama, AI membaca polanya dan menyusun prediksi soal beserta kuncinya.",
    keywords: "prediksi soal ujian tahun lalu bank soal uts uas kisi-kisi",
    body: `Menu [Ujian](/ujian) membantumu bersiap dari soal ujian lama.

## Caranya
1. Klik **Buat Prediksi**.
2. Masukkan soal lamanya. **Tidak wajib unggah file**: bisa unggah dokumen/foto (PDF, DOCX, PPTX, TXT, JPG, PNG; maksimal 10 file) **atau** tempel teks soalnya.
3. Pilih mata kuliahnya lewat chip (biasanya sudah terisi otomatis; bisa diubah nanti).
4. Judul koleksi dan jenis ujian sudah terisi otomatis dari nama file/teks; tinggal ubah kalau perlu, lalu klik **Buat Prediksi**.
5. AI menganalisis pola soalnya (topik yang sering muncul, bentuk soal, tingkat kesulitan), lalu menyusun prediksi soal beserta kunci jawabannya.

Bila kamu sudah punya materi di mata kuliah yang sama, materi terbarunya ikut dipakai sebagai acuan.

> **Penting:** prediksi adalah perkiraan dari pola, bukan bocoran soal. Tetap pelajari semua bab.`,
  },
  {
    slug: "ringkasan-kilat",
    category: "latihan",
    title: "Ringkasan Kilat sebelum ujian",
    desc: "Poin inti, rumus, istilah, dan jebakan tiap bab dalam satu halaman.",
    keywords: "ringkasan kilat cheat sheet rangkuman sebelum ujian cetak",
    body: `**Ringkasan Kilat** merangkum tiap bab jadi poin inti, rumus, istilah, dan **jebakan** yang sering membuat salah, ditutup **Cek cepat sebelum ujian**.

- Dibuat otomatis saat pertama kali dibuka, lalu disimpan.
- Bila catatan bab kamu ubah, muncul tombol **Perbarui** untuk menyusunnya ulang.
- Bisa dicetak untuk dibaca tanpa layar.

> Ringkasan Kilat paling berguna untuk **mengulang** materi yang sudah kamu pahami, bukan pengganti membaca bab.`,
  },

  // ---------- XP, Streak & Peringkat ----------
  {
    slug: "xp-dan-level",
    category: "progres",
    title: "Cara mendapatkan XP",
    desc: "Aktivitas yang memberi XP, cara naik level, dan aturan supaya tetap adil.",
    keywords: "xp poin level naik",
    body: `| Aktivitas | XP |
| --- | --- |
| Materi baru selesai diproses | 10 |
| Prediksi soal ujian selesai dibuat | 10 |
| Selesai membaca satu bab | 2 |
| Menjawab Latihan Soal Ujian, nilai ≥ 60 | 5 |
| Tiap jawaban kuis yang benar | 5 |
| Mengulang satu flashcard yang jatuh tempo | 1 |

## Supaya adil
- XP materi dan prediksi maksimal untuk **5 dokumen per hari**.
- Bab dan tiap soal ujian hanya memberi XP **sekali**. Bab harus berisi minimal 50 kata.
- Kuis yang diulang hanya memberi XP untuk **kenaikan** di atas nilai terbaikmu sebelumnya.
- Flashcard yang belum jatuh tempo tidak memberi XP.

## Level
Level naik makin lama makin butuh banyak XP: Level 2 di 50 XP, Level 3 di 200 XP, Level 4 di 450 XP, dan seterusnya. Level tidak berhenti di Level 20. Kamu tetap bisa terus naik.

Level dan progres XP-mu terlihat di kartu Level di Dashboard, dan sebagai cincin di sekeliling fotomu di [Profil](/profil) (lencana di bawahnya menunjukkan levelmu).

## Target harian
Kartu **Target Harian** di Dashboard menunjukkan XP hari ini dibanding targetmu. Targetnya mengikuti waktu belajar yang kamu pilih saat Kenalan: Santai 20 XP, Normal 40 XP, Serius 60 XP, atau Intens 100 XP. Ganti lewat **Ubah target** di kartu itu.

Setelah menyelesaikan kuis atau sesi flashcard, layar hasil menunjukkan kemajuan target harianmu dan merayakannya saat target tercapai.`,
  },
  {
    slug: "streak",
    category: "progres",
    title: "Menjaga streak",
    desc: "Kapan streak bertambah, kapan putus, dan cara melihat riwayat hari aktifmu.",
    keywords: "streak api hari berturut-turut putus rekor pelindung freeze absen",
    body: `Streak adalah jumlah **hari berturut-turut** kamu belajar.

## Aturannya
- Satu hari terhitung bila kamu **mendapat XP** hari itu. Cukup satu aktivitas kecil, misalnya menyelesaikan satu bab atau mengulang flashcard yang jatuh tempo.
- Hari dihitung dengan **waktu Indonesia bagian barat (WIB)**, berganti pukul 00.00 WIB.
- Bila satu hari penuh terlewat tanpa XP dan kamu tidak punya pelindung streak, streak mulai lagi dari awal.

## Pelindung streak
- Kamu mendapat **1 pelindung** setiap streak mencapai kelipatan **7 hari** (7, 14, 21, …). Paling banyak disimpan **2**.
- Bila kamu absen, pelindung **dipakai otomatis** (satu untuk tiap hari yang terlewat) saat kamu kembali, sehingga streak tidak putus. Streak tidak bertambah di hari yang dilindungi.
- Hari yang dilindungi tampil biru di kalender Streak (dengan ikon perisai di baris Minggu ini). Jumlah pelindungmu terlihat di halaman Streak dan kartu Level di Dashboard.

> **Penting:** mengulang kuis tanpa nilai yang lebih tinggi, atau membuka flashcard yang belum jatuh tempo, tidak memberi XP sehingga tidak menjaga streak.

## Melihat riwayat
Halaman [Streak](/streak) menampilkan streak saat ini, minggu ini, rekor terpanjangmu, kalender hari aktif per bulan, dan grafik **XP 7 hari terakhir** dengan garis target harian. Di kalender, hari berturut-turut tersambung jadi satu pita: jingga tua untuk streak yang sedang berjalan, jingga muda untuk streak sebelumnya.

Bila streakmu belum aman hari ini, Dashboard menampilkan pengingat **Jaga streak** yang langsung mengarah ke kartu yang jatuh tempo.`,
  },
  {
    slug: "leaderboard",
    category: "progres",
    title: "Leaderboard & peringkat kampus",
    desc: "Cara peringkat dihitung, peringkat antarkampus, dan cara menyembunyikan namamu.",
    keywords: "leaderboard peringkat ranking kampus juara sembunyi",
    body: `## Pilihan tampilan
- **Semua Mahasiswa**, **Kampus Saya**, atau **Antarkampus** (total XP mahasiswa tiap kampus).
- Urutkan berdasarkan XP **7 Hari** terakhir, XP **Total**, atau **Streak**.

Tiga besar tampil di podium. Bila kamu sudah punya peringkat tapi belum di podium, kartu **Peringkatmu** menunjukkan berapa XP lagi untuk menyalip orang di atasmu.

## Kampus
XP-mu ikut membawa nama kampus yang kamu pilih. Atur atau ganti kampus di [Profil](/profil).

## Tidak ingin tampil?
Matikan saklar **Tampil di Leaderboard** di Profil. XP dan streak-mu tetap tercatat, hanya namamu yang tidak muncul di peringkat.`,
  },

  // ---------- Akun & Privasi ----------
  {
    slug: "masuk-lupa-sandi",
    category: "akun",
    title: "Masuk & lupa kata sandi",
    desc: "Cara masuk dengan Google atau email, mengatur ulang kata sandi, dan solusi saat tidak bisa masuk.",
    keywords: "login masuk lupa password kata sandi reset tidak bisa masuk akun google gmail",
    body: `Masuk dengan **Google** (klik **Lanjutkan dengan Google**) atau dengan **email** dan **kata sandi** yang kamu pakai saat mendaftar.

## Masuk dengan Google
- Pilih akun Google-mu; kalau belum punya akun di mahasiswa.app, akunnya dibuat otomatis.
- Kami hanya menerima email, nama, dan ID akun Google-mu. Kata sandi Google tidak pernah sampai ke kami.
- Bila emailmu sudah terdaftar dengan kata sandi, akunnya disambungkan ke Google. Demi keamanan, kata sandi lamanya dinonaktifkan dan perangkat lain keluar. Mau bisa masuk dengan email lagi? Buat kata sandi baru lewat **Lupa kata sandi?** di bawah.

## Lupa kata sandi
1. Di halaman [Masuk](/login), klik **Lupa kata sandi?**.
2. Masukkan emailmu. Kami mengirim tautan untuk membuat kata sandi baru.
3. Buka tautannya (berlaku **1 jam**, sekali pakai), lalu buat kata sandi baru.

Setelah kata sandi diganti, semua perangkat lain otomatis keluar.

## Emailnya tidak datang?
- Cek folder **Spam** atau **Promosi**.
- Pastikan email yang kamu ketik sama dengan saat mendaftar.
- Tunggu beberapa menit, lalu coba kirim ulang. Tautan bisa diminta maksimal **3 kali per jam** untuk satu email, dan hanya tautan terbaru yang berlaku.
- Masih belum bisa? Hubungi kami lewat kontak di bagian bawah halaman ini.

## Mengganti kata sandi
Bila masih bisa masuk, ganti kata sandi di [Profil](/profil). Akun yang masuk lewat Google dan belum punya kata sandi membuatnya lewat **Lupa kata sandi?**.`,
  },
  {
    slug: "profil-preferensi",
    category: "akun",
    title: "Mengubah profil & preferensi belajar",
    desc: "Nama, foto, kampus, dan jawaban kenalan yang dipakai AI untuk menyesuaikan penjelasan.",
    keywords: "profil nama foto avatar kampus prodi preferensi gaya belajar",
    body: `Semua pengaturan akun ada di [Profil](/profil).

- **Nama panggilan & foto profil**: tampil di Leaderboard dan dipakai AI saat menyapamu di Chat. Ganti foto lewat baris **Foto profil** di bagian Akun, atau ketuk fotomu di bagian atas Profil.
- **Kampus & program studi**: menentukan peringkat kampusmu.
- **Jawaban kenalan** (jenjang, bidang, tujuan, bentuk soal ujian, hal yang menghambat belajar, gaya penjelasan, gaya bahasa): dipakai AI untuk menyesuaikan catatan, soal, dan jawaban Chat.

Perubahan preferensi berlaku untuk hasil AI berikutnya. Catatan yang sudah ada tidak berubah, kecuali kamu memakai **Buat ulang semua catatan dengan AI** (ikon ubah di samping judul materi). Editan dan progres baca materi itu akan diganti.

Di bagian **Preferensi Belajar**, jawaban kenalanmu dikelompokkan jadi tiga kartu: **Tentang kamu**, **Targetmu**, dan **Cara AI menjelaskan**. Tekan **Ubah** untuk mengganti jawabannya.

> Profil juga menampilkan **Ringkasan** (streak, XP, peringkat, hari aktif) dan **Belajar** (materi, bab dibaca, kuis, kartu dikuasai).`,
  },
  {
    slug: "tampilan",
    category: "akun",
    title: "Tema, ukuran teks, animasi & suara",
    desc: "Atur tampilan supaya nyaman dibaca lama di setiap perangkat.",
    keywords: "tema gelap terang dark mode ukuran huruf font teks animasi tampilan suara bunyi getar",
    body: `Buka bagian **Tampilan** di [Profil](/profil). Pengaturan ini disimpan **per perangkat**, jadi HP dan laptopmu bisa berbeda.

- **Tema**: Otomatis (mengikuti HP/laptop), Terang, atau Gelap. Bisa juga lewat tombol **Mode Gelap/Terang** di bagian bawah sidebar (di HP: menu **☰**). Halaman depan selalu tampil terang.
- **Ukuran teks bacaan**: perbesar bila mata cepat lelah saat membaca catatan.
- **Lebar baris**: **Nyaman** (sekitar 70 huruf per baris, paling mudah diikuti mata) atau **Lebar**.
- **Kurangi animasi**: mematikan semua gerakan dan transisi.
- **Efek suara**: bunyi pendek saat menjawab kuis, mengingat flashcard, dan menyelesaikan latihan (di HP juga getar singkat saat jawaban salah). Matikan bila belajar di tempat yang perlu tenang.`,
  },
  {
    slug: "privasi-data",
    category: "akun",
    title: "Keamanan & privasi materimu",
    desc: "Siapa yang bisa melihat materimu dan bagaimana datanya diproses.",
    keywords: "privasi aman keamanan data pribadi rahasia dijual",
    body: `- Materi, catatan, kuis, dan percakapanmu **hanya bisa dilihat akunmu sendiri**, kecuali bagian yang kamu bagikan lewat tautan.
- Isi materi dikirim ke penyedia AI **hanya** untuk membuat catatan, soal, dan jawaban untukmu. Data tidak dijual.
- Kata sandi disimpan dalam bentuk hash, bukan teks aslinya, sehingga kami pun tidak bisa membacanya.
- Kamu bisa menghapus materi kapan saja, atau [menghapus akun](/bantuan/hapus-akun) beserta semua datanya.

Rincian lengkap ada di [Kebijakan Privasi](/privasi).`,
  },
  {
    slug: "hapus-akun",
    category: "akun",
    title: "Menghapus akun",
    desc: "Menghapus akun beserta semua data belajarmu secara permanen.",
    keywords: "hapus akun delete tutup akun berhenti data",
    body: `1. Buka [Profil](/profil) dan gulir ke bagian pengaturan akun di bawah.
2. Pada baris **Hapus akun**, klik tombol **Hapus akun**.
3. Masukkan kata sandimu dan ketik **HAPUS** untuk konfirmasi. Kalau akunmu masuk lewat Google dan belum punya kata sandi, ketik emailmu sebagai gantinya.

> **Penting:** penghapusan bersifat **permanen**. Semua materi, file unggahan, catatan, flashcard, kuis, percakapan, XP, dan riwayat belajarmu ikut terhapus dan tidak bisa dikembalikan.

Hanya ingin berhenti tampil di peringkat? Cukup matikan **Tampil di Leaderboard** di Profil.`,
  },

  // ---------- Mengatasi Kendala ----------
  {
    slug: "materi-gagal",
    category: "kendala",
    title: "Materi gagal diproses",
    desc: "Penyebab umum materi gagal atau macet, dan cara mencoba lagi.",
    keywords: "gagal error macet tidak jadi proses stuck coba lagi",
    body: `Bila muncul **Gagal memproses materi**, klik **Coba lagi** di halaman materi itu. Sering kali gangguannya hanya sementara.

## Penyebab umum
- **File berisi gambar tanpa teks yang terbaca**, misalnya foto buram atau scan miring. Coba foto ulang dengan cahaya yang cukup.
- **File terkunci kata sandi** atau rusak. Buka dan simpan ulang filenya, lalu unggah lagi.
- **Video YouTube tanpa subtitle**. Lihat [Mengubah video YouTube jadi catatan](/bantuan/youtube).
- **Batas pemakaian AI** sedang tercapai. Lihat [batas harian](/bantuan/batas-ai).

## Terlalu lama?
Normalnya 1–3 menit. Bila lebih dari 10 menit belum selesai, muat ulang halaman. Bila masih macet, hapus materinya lalu buat ulang.

> Masih gagal juga? Hubungi kami dan sebutkan jenis file serta ukurannya.`,
  },
  {
    slug: "catatan-keliru",
    category: "kendala",
    title: "Isi catatan atau soal terasa keliru",
    desc: "Laporkan kesalahan AI dan perbaiki babnya, supaya kualitas catatan terus membaik.",
    keywords: "salah keliru error laporan lapor kesalahan ai halusinasi perbaiki",
    body: `AI bisa salah memahami materi. Bila menemukan catatan atau soal yang keliru:

1. Di akhir catatan bab, klik **Laporkan kesalahan**. Di Latihan Soal Ujian, tombolnya ada di tiap soal.
2. Tuliskan bagian yang salah dan seharusnya bagaimana.
3. Untuk catatan bab, centang **Perbaiki bab ini dengan AI sesuai laporanku** agar babnya langsung ditulis ulang.

Laporanmu kami baca untuk memperbaiki kualitas AI.

## Cara lain memperbaiki
- **Ubah langsung** teksnya di halaman bab, atau blok bagiannya lalu pilih **Ubah dengan AI** → **Periksa kebenaran**.
- **Revisi dengan AI** di akhir bab untuk memperbaiki satu bab penuh dengan perintahmu sendiri.
- Cocokkan dengan file aslinya di menu **Dokumen**.`,
  },
  {
    slug: "batas-ai",
    category: "kendala",
    title: "Pesan “Terlalu cepat” atau batas harian",
    desc: "Kenapa ada batas pemakaian AI dan kapan kamu bisa memakainya lagi.",
    keywords: "batas limit terlalu cepat terlalu banyak permintaan kuota harian",
    body: `Supaya layanan tetap lancar dan gratis untuk semua mahasiswa, pemakaian AI dibatasi secara wajar.

| Pesan | Artinya | Yang perlu dilakukan |
| --- | --- | --- |
| **Terlalu cepat** | Lebih dari 12 permintaan AI dalam satu menit | Tunggu sekitar satu menit |
| **Terlalu banyak permintaan** | Terlalu banyak aksi dalam satu menit | Tunggu sebentar |
| **Batas pemakaian AI hari ini sudah tercapai** | Sudah 300 permintaan AI dalam 24 jam | Coba lagi besok |

Membaca catatan, mengulang flashcard, dan mengerjakan kuis yang sudah dibuat **tidak** memakai kuota AI, jadi tetap bisa dilakukan.`,
  },
];

export const helpArticle = (slug: string) => HELP_ARTICLES.find((a) => a.slug === slug);
export const helpCategory = (id: string) => HELP_CATEGORIES.find((c) => c.id === id);
export const articlesIn = (id: string) => HELP_ARTICLES.filter((a) => a.category === id);

/** Markdown → teks polos (untuk pencarian). */
function plainText(md: string) {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\|?\s*-{3,}.*$/gm, "")
    .replace(/[#>*_`|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Artikel lain untuk dibaca berikutnya: sekategori dulu, lalu dari kategori berikutnya. */
export function relatedArticles(a: HelpArticle, n = 3) {
  const same = articlesIn(a.category).filter((x) => x.slug !== a.slug);
  const i = HELP_CATEGORIES.findIndex((c) => c.id === a.category);
  const next = articlesIn(HELP_CATEGORIES[(i + 1) % HELP_CATEGORIES.length].id);
  return [...same, ...next].slice(0, n);
}

export type HelpIndexItem = { slug: string; category: string; title: string; desc: string; text: string };

/** Data ringkas untuk pencarian di browser (tanpa Markdown). */
export const helpIndex = (): HelpIndexItem[] =>
  HELP_ARTICLES.map((a) => ({
    slug: a.slug,
    category: a.category,
    title: a.title,
    desc: a.desc,
    text: [a.keywords, plainText(a.body)].filter(Boolean).join(" "),
  }));
