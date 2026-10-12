/**
 * Panduan belajar publik (/belajar) — konten SEO untuk mahasiswa yang mencari cara belajar,
 * cara membuat catatan, dan prediksi soal ujian. Sengaja gaya Pusat Bantuan: polos, mudah dibaca,
 * dan tiap halaman menjawab satu kata kunci pencarian.
 * - `body` ditulis dalam Markdown sederhana (sama seperti artikel bantuan: `## Subjudul`, daftar, **tebal**).
 * - `faqs` juga dirender sebagai FAQPage di JSON-LD, jadi jawabannya harus berdiri sendiri.
 * - Jangan mencantumkan vendor/model/teknologi apa pun (aturan AGENTS.md §10); cukup "mahasiswa.app" dan "AI".
 */

export type Guide = {
  slug: string;
  /** Judul halaman (metadata, ≤ 60 karakter; template root menambah "· Mahasiswa.app"). */
  title: string;
  /** Deskripsi untuk mesin pencari, ≤ 160 karakter. */
  desc: string;
  /** Label pendek untuk tautan header /belajar (≤ 15 karakter). */
  nav: string;
  /** Kata kunci pencarian yang dibidik (dokumentasi saja, tidak dipakai render). */
  keywords: string;
  /** Tanggal terakhir isi diperbarui (YYYY-MM-DD) — dipakai di halaman & JSON-LD. */
  updated: string;
  body: string;
  faqs: { q: string; a: string }[];
  /** Slug artikel Pusat Bantuan terkait (`src/lib/help.ts`) — tautan silang SEO:
   *  ditampilkan sebagai "Baca juga di Pusat Bantuan" di akhir panduan, dan baliknya
   *  sebagai "Panduan belajar terkait" di artikel bantuan yang disebut. */
  help: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "cara-belajar-efektif-uts-uas",
    title: "Cara Belajar Efektif untuk UTS & UAS",
    desc: "Teknik belajar yang terbukti berhasil untuk ujian kuliah: latihan mengingat, pengulangan berjarak, dan menjelaskan dengan kata-katamu sendiri.",
    nav: "Cara belajar",
    keywords: "cara belajar efektif cara belajar ujian uts uas kuliah tips belajar mahasiswa",
    updated: "2026-10-10",
    help: ["kuis", "flashcards", "jelaskan-dengan-kata-sendiri"],
    body: `Ujian tinggal dua minggu lagi, dan baru kali ini kamu membuka catatannya? Tenang, kamu tidak sendirian. Tapi sebelum menumpuk semuanya ke satu malam belajar maraton, ada baiknya tahu dulu: hasil riset puluhan tahun di bidang psikologi belajar menunjukkan bahwa **cara belajar menentukan hasil lebih besar daripada lama waktu belajar**.

Halaman ini merangkum teknik-teknik yang paling sering terbukti berhasil — bukan mitos, bukan trik cepat — dan bagaimana mempraktikkannya untuk UTS atau UAS.

## Kenali dulu musuh utamamu: membaca ulang

Kebiasaan paling umum saat belajar adalah membaca ulang catatan dan menandai (stabilo) bagian penting. Terasa efektif karena semakin sering dibaca, semakin *familiar* tulisannya — padahal familiar bukan berarti paham. Otak hanya merasa "oh, ini pernah kubaca", bukan benar-benar bisa menjelaskannya.

Tanda paling jujur: coba jelaskan materi itu ke temanmu tanpa melihat catatan. Kalau macet di kalimat kedua, artinya kamu belum paham, hanya hafal bentuk hurufnya.

## Teknik 1: Latihan mengingat, bukan membaca ulang

Teknik paling kuat di riset belajar disebut *retrieval practice*: **memaksa otak mengeluarkan isi dari ingatan**, bukan memasukkannya lagi dan lagi.

Cara mempraktikkannya:

1. Baca satu bab sampai kamu rasa paham garis besarnya.
2. Tutup catatannya, lalu tulis di kertas: apa isi bab itu? Rumus apa saja? Contoh apa yang dipakai?
3. Buka kembali catatanmu dan cek: apa yang hilang atau salah.
4. Ulangi untuk bagian yang tadi tidak bisa kamu ingat.

Sekali mencoba mengingat lalu mengecek jawaban memberi hasil jauh lebih besar daripada tiga kali membaca ulang. Saat ujian, yang diminta memang *mengeluarkan* isi dari kepala — jadi latihannya harus sama bentuknya.

## Teknik 2: Ulangi dengan jeda, bukan sekaligus

Kalau kamu menguasai sesuatu hari ini dan tidak pernah menyentuhnya lagi sampai ujian, sebagian besar akan menguap dalam beberapa hari — itu normal, namanya kurva lupa. Penawarnya sederhana: **ulang dalam jeda yang makin lama makin panjang**.

Contoh jadwal untuk satu bab:

- **Hari 1**: pelajari dan pahami.
- **Hari 2**: tutup catatan, ingatkan kembali isinya.
- **Hari 5–7**: ulangi sekali lagi, tambahkan soal latihan.
- **Hari 14**: ulang terakhir sebelum ujian.

Mengulang lima kali lima belasan menit dalam dua minggu jauh lebih kuat daripada sekali dua jam. Kartu belajar (flashcard) memakai prinsip ini secara otomatis: kartu yang sudah kamu kuasai muncul lebih jarang, kartu yang masih goyah muncul lebih sering.

## Teknik 3: Jelaskan dengan kata-katamu sendiri

Cara tercepat mengetahui kamu benar-benar paham: **jelaskan materi seolah-olah mengajari orang lain**, dengan bahasamu sendiri, tanpa istilah berat.

Kalimatmu bakal tersendat di titik yang belum kamu pahami — dan justru di situlah letak bahan belajarmu berikutnya. Buka catatan hanya untuk mengisi lubang itu, lalu jelaskan lagi dari awal sampai lancar.

Bonusnya: materi yang sudah kamu "miliki" dalam bahasa sendiri jauh lebih sulit terlupakan, dan lebih mudah kamu pakai menjawab soal esai yang redaksinya beda dari catatan dosen.

## Teknik 4: Latih dengan soal, bukan cuma baca

Ujian isinya soal, maka latihan terbaik juga soal — bukan membaca lagi teorinya.

1. Kumpulkan soal-soal tahun lalu, soal kuis di kelas, atau soal latihan di buku.
2. Kerjakan tanpa melihat kunci, catat waktu pengerjaannya.
3. Periksa jawabanmu, tandai bab mana yang paling banyak salahnya.
4. Pelajari bab itu lagi dengan Teknik 1, lalu kerjakan soal lain dari bab yang sama.

Kalau soal tahun lalu tersedia, itu emas: pola soal dosen biasanya berulang dari tahun ke tahun. Panduan [cara memprediksi soal UTS/UAS](/belajar/prediksi-soal-uts-uas) membahasnya lebih jauh.

## Susun jadwal kecil yang bisa kamu tepati

Rencana belajar gagal paling sering karena dibuat terlalu besar. Yang berhasil biasanya membosankan tapi konsisten:

- **Sesi 25–45 menit**, satu bab atau satu topik saja, lalu istirahat singkat.
- **Sedikit tapi tiap hari** mengalahkan maraton akhir pekan — ingatan terbentuk dari pengulangan, bukan durasi.
- Mulai dari bab yang paling sering keluar di ujian, bukan bab yang paling mudah.
- Sisakan hari terakhir sebelum ujian untuk simulasi: kerjakan satu set soal utuh dengan waktu terukur.

## Terapkan semuanya di mahasiswa.app

Semua teknik di atas sudah tertanam dalam alur mahasiswa.app, jadi kamu tidak perlu mengatur jadwal sendiri:

- **Catatan per bab** dari materi kuliahmu (PDF, slide, foto catatan, sampai video) — tiap bab sudah menjelaskan istilahnya dulu, lalu contohnya.
- **Kuis dan flashcard** otomatis dari materimu untuk latihan mengingat; flashcard menjadwalkan pengulangan untukmu.
- **"Jelaskan dengan kata-katamu"** di tiap bab: tulis penjelasanmu, AI memberi umpan balik mana yang sudah paham dan mana yang goyah.
- **Prediksi soal UTS/UAS** dari soal tahun lalu, lengkap dengan kunci jawaban.

Daftar gratis di [mahasiswa.app](/register), upload satu materi, dan coba satu putaran penuh: baca satu bab, kerjakan kuisnya, lalu jelaskan isinya dengan kata-katamu sendiri.`,
    faqs: [
      {
        q: "Berapa jam sehari waktu belajar yang ideal?",
        a: "Yang menentukan hasil bukan jumlah jam, tapi kualitas latihannya. Dua sesi fokus 30–45 menit sehari dengan latihan mengingat dan soal biasanya lebih berhasil daripada belajar berjam-jam sambil membaca ulang. Yang penting rutin: sedikit tiap hari lebih kuat daripada maraton sekali seminggu.",
      },
      {
        q: "Apakah belajar semalaman sebelum ujian (sistem kebut semalam) efektif?",
        a: "Untuk bertahan sampai ujian selesai, tidak. Yang dihafal semalam cepat menguap, dan kurang tidur menurunkan daya ingat jangka pendek justru saat kamu paling membutuhkannya. Sistem kebut semalam paling-paling cocok untuk mengulang ringkasan beberapa jam sebelum ujian — bukan untuk mempelajari materi baru.",
      },
      {
        q: "Bagaimana kalau saya bukan tipe orang yang hafal?",
        a: "Tidak ada yang salah denganmu — yang sering salah adalah metodenya. Mengandalkan membaca ulang memang jarang berhasil untuk siapa pun. Latihan mengingat, pengulangan berjarak, dan menjelaskan dengan kata-kata sendiri terbukti bekerja lintas jurusan, dari kedokteran sampai sastra, karena melatih pemahaman, bukan menghafal huruf.",
      },
    ],
  },
  {
    slug: "cara-membuat-catatan-kuliah",
    title: "Cara Membuat Catatan Kuliah yang Rapi",
    desc: "Panduan membuat catatan kuliah yang enak dibaca ulang: pahami dulu, tulis dengan struktur, ringkas dengan kata-katamu sendiri, lalu ubah jadi alat latihan.",
    nav: "Catatan kuliah",
    keywords: "cara membuat catatan kuliah catatan kuliah rapi ringkasan materi kuliah teknik mencatat",
    updated: "2026-10-10",
    help: ["materi-pertama", "format-file", "pengaturan-catatan"],
    body: `Catatan kuliah yang bagus bukan catatan yang paling tebal atau paling rapi tulisannya — tapi catatan yang **enak dibaca ulang dua minggu kemudian**, saat kamu sudah lupa konteks kelasnya. Sayangnya, kebanyakan catatan mahasiswa gagal di titik itu.

Berikut cara membuat catatan yang benar-benar bekerja untukmu, dari saat di kelas sampai menjelang ujian.

## Masalah catatan "mesin ketik"

Saat kuliah, godaan terbesar adalah menyalin semua yang dosen bilang (atau memotret semua slide) mentah-mentah. Hasilnya arsip, bukan catatan: lengkap, tapi saat dibaca ulang isinya sama asingnya dengan materi aslinya. Menyalin kata demi kata nyaris tidak menambah pemahaman, karena otakmu berhenti di "tulis", tidak sampai ke "pahami".

Prinsipnya: **catatan adalah surat untuk dirimu di masa depan** — versi yang sudah kamu cerna, bukan salinan dokumen dosen.

## Tulis dengan struktur, bukan aliran

Otak lebih mudah menyimpan informasi yang punya struktur. Sebelum menulis, pastikan kamu tahu di mana letak sesuatu:

- **Satu bab atau topik per bagian**, dengan judul yang jelas.
- **Subjudul untuk tiap ide besar** — seperti bab di buku.
- **Satu poin satu baris**, kalimat utuh, bukan potongan kata yang hanya kamu mengerti saat itu.
- **Contoh dan rumus selalu dicatat bersama penjelasannya**, bukan berdiri sendiri.

Kalau dosen bicaranya cepat, jangan kejar kalimatnya. Catat **garis besar dan contohnya**, tandai bagian yang belum keburu, dan lengkapi di hari yang sama selagi ingatannya masih segar. Slide mentah biasanya bisa diunduh — yang tidak bisa diunduh adalah penjelasan dosen, jadi itu yang utama dicatat.

## Ringkas ulang dengan kata-katamu sendiri

Langkah paling menentukan terjadi **setelah** kelas: baca sekilas catatanmu, lalu tulis ulang versi singkatnya dengan bahasamu sendiri, sebaiknya di hari yang sama.

- Tulis seperti sedang menjelaskan ke teman yang tidak ikut kelas.
- Kalau ada bagian yang tidak bisa kamu jelaskan dengan kata-kata sendiri, tandai — itu bagian yang belum kamu pahami, bukan yang "belum sempat dicatat".
- Tanyakan ke teman atau dosen (atau ke AI) khusus untuk bagian bertanda itu.

Proses menulis ulang ini sekaligus latihan mengingat pertamamu. Satu kerja, dua hasil.

## Pisahkan istilah dan rumus

Istilah baru dan rumus adalah dua hal yang paling sering dicari saat belajar ulang, jadi jangan biarkan mereka tercecer:

- **Buat daftar istilah** di awal atau akhir bab: istilah, artinya dalam satu kalimat sederhana, dan konteks pemakaiannya.
- **Kumpulkan rumus** di satu tempat dengan keterangan: untuk apa rumus ini, dan satu contoh pemakaian. Rumus tanpa contoh hampir selalu lupa cara pakainya.
- **Tabel untuk perbandingan**: beda dua konsep, tahapan, atau kronologi selalu lebih mudah diingat dalam bentuk tabel.

## Ubah catatan jadi alat latihan

Catatan yang berhenti di "tersimpan rapi" baru setengah jalan. Menjelang ujian, yang naikkan nilai adalah latihan — jadi begitu bab dirasa paham, ubah isinya jadi:

- **Soal-soal kecil** dari tiap subjudul ("apa itu X?", "kapan dipakai Y?").
- **Kartu hafalan (flashcard)** untuk istilah dan rumus.
- **Ringkasan satu halaman** per bab untuk pengulangan cepat.

Kalau terasa banyak pekerjaan, itu memang pekerjaan yang dulu harus kamu lakukan manual. Sekarang bisa dibantu AI — lihat bagian berikutnya.

## Biarkan AI yang menyusun, kamu yang memahami

Di [mahasiswa.app](/register) kamu bisa upload PDF, slide, foto catatan tulisan tangan, sampai video kuliah, dan AI menyusunnya menjadi **catatan per bab** yang siap dibaca: istilah penting dijelaskan dulu, tiap bagian punya contoh, dan rumus ditulis rapi.

Kamu tetap memegang bagian terpentingnya: memahami dan menjelaskan ulang. Dari catatan itu kamu langsung bisa membuat **flashcard dan kuis** untuk latihan mengingat, melihat **mind map** untuk gambaran besar, dan mengecek pemahamanmu lewat "jelaskan dengan kata-katamu sendiri" — semua dari materi yang sama.

Panduan lengkap cara belajar dengan catatan AI ada di [cara belajar efektif untuk UTS & UAS](/belajar/cara-belajar-efektif-uts-uas).`,
    faqs: [
      {
        q: "Apakah catatan harus rapi dan indah supaya efektif?",
        a: "Tidak. Yang penting catatanmu berstruktur (bab, subjudul, poin) dan ditulis dengan bahasamu sendiri, bukan disalin mentah. Catatan yang indah tapi hanya salinan slide biasanya kalah oleh catatan berantakan yang isinya penjelasan versimu sendiri.",
      },
      {
        q: "Bagaimana kalau dosen ngomongnya cepat dan slide-nya padat?",
        a: "Jangan kejar menyalin semuanya. Catat garis besar, contoh, dan penjelasan yang tidak ada di slide; tandai yang ketinggalan dan lengkapi di hari yang sama selagi masih ingat. Slide aslinya biasanya bisa diunduh — penjelasan dosen tidak, jadi itu prioritas utama mencatat.",
      },
      {
        q: "Bolehkah memakai AI untuk membuat catatan kuliah?",
        a: "Boleh, asalkan kamu tetap memprosesnya sendiri: baca catatan AI-nya, cek istilah-istilahnya, lalu jelaskan ulang dengan kata-katamu. AI mempercepat bagian merapikan dan meringkas; pemahaman tetap dibangun saat kamu membaca dan menjelaskan ulang — sama seperti ketika kamu meringkas catatan teman.",
      },
    ],
  },
  {
    slug: "prediksi-soal-uts-uas",
    title: "Cara Prediksi Soal UTS & UAS",
    desc: "Prediksi soal ujian bukan tebakan: kenali pola soal tahun lalu, ubah jadi latihan lengkap dengan kunci jawaban, dan fokus ke bab yang paling sering keluar.",
    nav: "Prediksi soal",
    keywords: "prediksi soal uts uas soal tahun lalu persiapan ujian kuliah latihan soal",
    updated: "2026-10-10",
    help: ["prediksi-ujian", "soal-ujian", "mata-kuliah"],
    body: `Setiap semester, soal UTS dan UAS terasa misterius — padahal biasanya tidak. Dosen punya gaya sendiri dalam membuat soal, gaya itu berulang dari tahun ke tahun, dan soal tahun lalu adalah petunjuk paling jujurnya. Mempelajari pola soal bukan curang; itu cara belajar yang paling terarah.

Panduan ini membahas cara membaca pola soal tahun lalu dan mengubahnya menjadi latihan yang membuatmu siap, bukan sekadar berharap.

## Prediksi soal = membaca pola, bukan mencari bocoran

Yang sering keliru dipahami: memprediksi soal bukan menebak "soal nomor 3 besok isinya apa". Yang benar: **mengenali jenis soal yang dosen suka keluarkan** — bab mana yang selalu muncul, bentuk soalnya pilihan ganda atau esai, dan kemampuan apa yang diuji (menghitung, menjelaskan, atau menganalisis kasus).

Dosen yang tiap tahun mengajar materi sama, dengan format ujian sama, wajar menghasilkan pola yang mirip. Makin banyak soal tahun lalu yang kamu punya, makin jelas polanya.

## Langkah 1: Kumpulkan soal tahun lalu

Kumpulkan soal **2–3 tahun terakhir**, sebanyak mungkin jenis ujian (UTS, UAS, kuis):

- Dari kakak tingkat — cara paling umum dan paling cepat.
- Grup angkatan atau forum kampus, tempat soal tahun lalu sering dibagikan ulang.
- Koleksi himpunan atau lab; banyak yang menyimpan arsip soal.

Foto hasil ponsel pun cukup — yang penting soal, pilihan, dan (kalau ada) kuncinya terbaca jelas. Jangan lupa soal dari kuis di kelas: sering kali bentuknya persis versi kecil dari soal UTS.

## Langkah 2: Kenali polanya

Dengan semua soal di depanmu, tandai tiga hal:

1. **Bab yang paling sering keluar** — hitung berapa kali tiap bab muncul di semua soal.
2. **Bentuk soal yang dipakai dosen** untuk tiap bab: pilihan ganda, esai, hitungan, atau studi kasus.
3. **Jenis kemampuan yang diminta**: menghafal istilah, menjelaskan proses, menghitung dengan rumus, atau menganalisis kasus nyata.

Bab yang muncul di semua tahun hampir pasti keluar lagi. Bab yang sekali muncul dua tahun lalu tetap perlu dipelajari, tapi tidak lebih dulu.

Contoh cara meringkasnya untuk satu mata kuliah:

| Bab | Tahun lalu | Bentuk soal yang sering |
| --- | --- | --- |
| Bab 3 | Selalu keluar | Esai: jelaskan prosesnya |
| Bab 5 | Sering keluar | Hitungan dengan rumus |
| Bab 7 | Sekali | Pilihan ganda konsep |

## Langkah 3: Susun soal latihan versimu

Dari pola itu, buat latihan yang meniru ujian aslinya:

- Untuk tiap bab prioritas, cari atau susun 3–5 soal **dengan bentuk yang sama** seperti soal tahun lalu.
- **Kerjakan dengan waktu terukur**, tanpa buka catatan — persis kondisi ujian.
- Buat atau cari **kunci jawabannya**, lalu periksa jujur: mana yang salah dan kenapa.

Menjawab dengan kunci di depan mata terasa enak tapi menipu — saat ujian tidak ada yang menemani jawabanmu. Kalau kunci jawaban resminya tidak ada, jawaban soal tahun lalu bisa kamu susun sendiri dari materi kuliah, atau minta AI membantu menyusun dan menilai jawabanmu.

## Langkah 4: Perbaiki titik terlemah

Hasil latihan itu peta kelemahanmu:

1. Urutkan bab dari yang paling banyak salahnya.
2. Pelajari lagi bab teratas dengan cara yang benar: pahami dulu, tutup catatan, tulis ulang dengan kata-katamu sendiri (lihat [cara belajar efektif untuk UTS & UAS](/belajar/cara-belajar-efektif-uts-uas)).
3. Kerjakan lagi soal dari bab itu, dari soal tahun yang berbeda.
4. Ulangi sampai urutan salahmu rata — lalu kerjakan satu set soal utuh sebagai simulasi terakhir.

## Biarkan AI membaca polanya di mahasiswa.app

Bagian yang paling melelahkan dari metode ini — menyortir banyak lembar soal dan menebak polanya — bisa diambil alih AI. Di menu **Ujian** [mahasiswa.app](/register), kamu mengunggah soal-soal tahun lalu (foto juga bisa, berapa pun lembar), memilih jenis ujiannya, dan AI menganalisis polanya lalu menyusun **prediksi soal lengkap dengan kunci jawaban** untuk kamu latih.

Satu hal yang perlu jujur: prediksi tetap prediksi. Ia membuat latihanmu terarah, bukan menggantikan belajar — dan pasti bukan bocoran. Anggap ia seperti kumpulan soal buatan kakak tingkat yang sangat teliti.`,
    faqs: [
      {
        q: "Apakah soal hasil prediksi pasti keluar di ujian?",
        a: "Tidak ada jaminan, dan waspadai siapa pun yang menjanjikan itu. Prediksi yang baik memperbesar peluangmu belajar di tempat yang tepat, karena pola soal dosen biasanya berulang. Tetap pelajari seluruh materi utama; prediksi hanya menentukan urutan prioritasnya.",
      },
      {
        q: "Berapa lembar soal tahun lalu yang dibutuhkan?",
        a: "Makin banyak makin jelas polanya, tapi dua tahun terakhir biasanya sudah cukup untuk melihat bab dan bentuk soal favorit dosen. Soal kuis di kelas juga berguna karena formatnya sering sama dengan versi kecil soal UTS.",
      },
      {
        q: "Apakah menganalisis soal tahun lalu termasuk kecurangan?",
        a: "Tidak. Soal tahun lalu adalah bahan belajar yang beredar resmi di lingkungan kampus, dan menganalisis polanya sama seperti belajar dari kisi-kisi. Yang disebut kecurangan adalah mendapatkan soal asli yang belum diujikan — itu berbeda dan memang tidak boleh.",
      },
    ],
  },
];

/** Panduan berdasarkan slug (untuk /belajar/[slug]). */
export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
