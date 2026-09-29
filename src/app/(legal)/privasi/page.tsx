import Link from "next/link";
import type { Metadata } from "next";
import { LegalHeader, LegalSection, contactText } from "@/components/Legal";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Data apa yang dikumpulkan mahasiswa.app, untuk apa, siapa yang memprosesnya, dan hak kamu atas datamu.",
};

/** Kebijakan Privasi (mengacu UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi). Perbarui bila ada penyedia baru. */
export default function PrivacyPage() {
  return (
    <article>
      <LegalHeader title="Kebijakan Privasi" updated="28 September 2026">
        Kami tahu materi kuliah dan catatan belajarmu itu pribadi. Halaman ini menjelaskan dengan bahasa sederhana data apa
        yang kami simpan, untuk apa, siapa saja yang ikut memprosesnya, dan bagaimana kamu bisa menghapusnya.
      </LegalHeader>

      <LegalSection n={1} title="Data yang kami kumpulkan">
        <ul>
          <li>
            <b>Akun:</b> email, kata sandi (disimpan dalam bentuk hash, bukan teks aslinya), nama panggilan, kampus, program
            studi, jawaban saat kenalan (jenjang, bidang, tujuan, gaya belajar, dll.), dan foto profil bila kamu mengunggahnya.
          </li>
          <li>
            <b>Materi & hasil belajar:</b> file yang kamu unggah (PDF, Word, PowerPoint, foto, teks), tautan & transkrip video
            YouTube yang kamu tempel, catatan bab, flashcard, kuis & jawabanmu, percakapan dengan AI, mind map, dan nilai.
          </li>
          <li>
            <b>Pemakaian:</b> halaman yang dibuka, lama aktif belajar, jenis perangkat (HP/tablet/laptop), dan kejadian seperti
            &ldquo;kuis selesai&rdquo;. Alamat IP hanya dipakai sesaat untuk membatasi spam dan tidak disimpan di database.
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={2} title="Untuk apa data dipakai">
        <ul>
          <li>Menjalankan fitur: membuat catatan, flashcard, kuis, prediksi soal, mind map, dan menjawab pertanyaanmu.</li>
          <li>Menyesuaikan penjelasan AI dengan profil belajarmu (misalnya jenjang, tujuan, dan hal yang menghambat belajarmu).</li>
          <li>Menghitung XP, streak, dan Leaderboard.</li>
          <li>Menjaga keamanan: mencegah spam, penyalahgunaan, dan akun yang diambil alih.</li>
          <li>Memperbaiki produk lewat statistik pemakaian.</li>
        </ul>
        <p>
          Kami <b>tidak menjual</b> datamu dan <b>tidak memakainya untuk iklan</b>.
        </p>
      </LegalSection>

      <LegalSection n={3} title="Pihak lain yang ikut memproses">
        <p>Supaya fitur AI bisa berjalan, sebagian isi materi dan pertanyaanmu dikirim seperlunya ke penyedia berikut:</p>
        <ul>
          <li>
            <b>Nous Research</b> (model DeepSeek) dan <b>Groq</b>: menyusun catatan, soal, penilaian jawaban, dan jawaban chat.
          </li>
          <li>
            <b>Mistral AI</b>: membaca tulisan dari foto dan PDF hasil scan.
          </li>
          <li>
            <b>Microsoft Office Online</b>: menampilkan file Word/PowerPoint di halaman Dokumen lewat tautan sementara yang
            kedaluwarsa dalam beberapa jam.
          </li>
          <li>
            <b>YouTube</b>: mengambil subtitle video yang kamu tempel.
          </li>
          <li>
            <b>Resend</b>: mengirim email untuk mengatur ulang kata sandi (bila fitur email aktif).
          </li>
          <li>
            <b>Google</b>: ikon logo kampus dimuat dari layanan ikon situs milik Google.
          </li>
        </ul>
        <p>
          Tiap penyedia punya kebijakan privasinya sendiri. Hindari mengunggah data pribadi sensitif milikmu maupun orang lain
          (misalnya NIK, nomor rekening, atau data kesehatan) ke dalam materi.
        </p>
      </LegalSection>

      <LegalSection n={4} title="Yang bisa dilihat pengguna lain">
        <ul>
          <li>Nama panggilan, foto profil, kampus, XP, dan streak tampil di Leaderboard.</li>
          <li>
            Materi dan catatanmu <b>hanya bisa dilihat olehmu</b>, kecuali kamu membagikannya lewat tombol Bagikan. Siapa pun
            yang memegang tautan itu bisa membaca bagian yang kamu centang, dan kamu bisa mematikannya kapan saja.
          </li>
        </ul>
      </LegalSection>

      <LegalSection n={5} title="Penyimpanan & keamanan">
        <ul>
          <li>Kata sandi disimpan dengan hash bcrypt; sesi masuk memakai cookie yang tidak bisa dibaca skrip halaman.</li>
          <li>Data disimpan selama akunmu aktif. Materi yang kamu hapus ikut menghapus file unggahan dan turunannya.</li>
          <li>Ganti kata sandi atau atur ulang lewat email akan mengeluarkan akunmu dari perangkat lain.</li>
        </ul>
      </LegalSection>

      <LegalSection n={6} title="Hak kamu">
        <p>Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, kamu berhak:</p>
        <ul>
          <li>
            Melihat dan memperbarui data akun serta preferensi belajarmu di{" "}
            <Link href="/profil" className="font-semibold text-primary hover:underline">
              Profil
            </Link>
            .
          </li>
          <li>Menghapus materi, catatan, flashcard, dan percakapan kapan saja.</li>
          <li>
            <b>Menghapus akun beserta seluruh datanya</b> lewat Profil → Hapus akun. Penghapusan bersifat permanen.
          </li>
          <li>Meminta salinan atau penjelasan tentang datamu melalui kontak di bawah.</li>
        </ul>
      </LegalSection>

      <LegalSection n={7} title="Cookie & penyimpanan di perangkat">
        <p>
          Kami memakai cookie sesi (wajib untuk tetap masuk) dan penyimpanan lokal browser untuk pengaturan tampilan seperti
          tema dan ukuran teks. Tidak ada cookie iklan atau pelacak pihak ketiga.
        </p>
      </LegalSection>

      <LegalSection n={8} title="Pengguna di bawah umur">
        <p>
          mahasiswa.app ditujukan untuk pelajar dan mahasiswa. Bila kamu berusia di bawah 18 tahun, gunakan layanan ini dengan
          sepengetahuan dan izin orang tua atau wali.
        </p>
      </LegalSection>

      <LegalSection n={9} title="Perubahan & kontak">
        <p>
          Bila kebijakan ini berubah, versi terbaru dan tanggal berlakunya akan tampil di halaman ini. Pertanyaan atau
          permintaan terkait datamu bisa disampaikan lewat {contactText()}.
        </p>
      </LegalSection>
    </article>
  );
}
