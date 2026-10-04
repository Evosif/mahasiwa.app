import Link from "next/link";
import type { Metadata } from "next";
import { LegalHeader, LegalSection, contactText } from "@/components/Legal";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Data apa yang dikumpulkan mahasiswa.app, untuk apa, siapa yang memprosesnya, dan hak kamu atas datamu.",
  alternates: { canonical: "/privasi" },
};

/**
 * Kebijakan Privasi (mengacu UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi). Pihak ketiga ditulis per KATEGORI
 * layanan; jangan sebut nama vendor/model/pustaka (permintaan pemilik), kecuali yang memang terlihat pengguna (Google, YouTube).
 * Perbarui bila ada kategori penyedia atau jenis data baru.
 */
export default function PrivacyPage() {
  return (
    <article>
      <LegalHeader title="Kebijakan Privasi" updated="4 Oktober 2026">
        Kami tahu materi kuliah dan catatan belajarmu itu pribadi. Halaman ini menjelaskan dengan bahasa sederhana data apa
        yang kami simpan, untuk apa, siapa saja yang ikut memprosesnya, dan bagaimana kamu bisa menghapusnya.
      </LegalHeader>

      <LegalSection n={1} title="Data yang kami kumpulkan">
        <ul>
          <li>
            <b>Akun:</b> email, kata sandi (disimpan dalam bentuk hash, bukan teks aslinya), nama panggilan, kampus, program
            studi, jawaban saat kenalan (jenjang, bidang, tujuan, gaya belajar, dll.), dan foto profil bila kamu mengunggahnya.
            Bila kamu masuk dengan Google, kami menerima email, nama, dan ID akun Google-mu (bukan kata sandi Google-mu) dan
            menyimpannya di akunmu.
          </li>
          <li>
            <b>Kenalan sebelum punya akun:</b> bila kamu mengisi pertanyaan kenalan sebelum mendaftar, jawabanmu (termasuk
            nama panggilan dan kampus yang kamu ketik), layar yang kamu capai, asal kunjungan (misalnya dari Instagram),
            jenis perangkat, dan kode acak anonim di perangkatmu kami simpan agar bisa dilanjutkan setelah kamu membuat akun
            dan untuk memahami di mana pengunjung berhenti. Email dan kata sandi tidak dikirim sebelum kamu menekan tombol
            buat akun.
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
        <p>
          Supaya layanan bisa berjalan, sebagian data dikirim seperlunya ke penyedia layanan pihak ketiga yang bekerja untuk
          kami, hanya untuk keperluan berikut:
        </p>
        <ul>
          <li>
            <b>Layanan pemrosesan AI:</b> isi materi dan pertanyaanmu, untuk menyusun catatan, soal, penilaian jawaban, dan
            jawaban chat, serta membaca tulisan dari foto dan PDF hasil scan.
          </li>
          <li>
            <b>Layanan penampil dokumen:</b> file Word/PowerPoint di halaman Dokumen, lewat tautan sementara yang kedaluwarsa
            dalam beberapa jam.
          </li>
          <li>
            <b>Layanan pengiriman email:</b> alamat emailmu, untuk mengirim tautan atur ulang kata sandi.
          </li>
          <li>
            <b>YouTube:</b> tautan video yang kamu tempel, untuk mengambil subtitlenya.
          </li>
          <li>
            <b>Google:</b> layanan Masuk dengan Google, hanya bila kamu memilihnya.
          </li>
          <li>
            <b>Layanan ikon situs:</b> alamat situs kampus, untuk menampilkan logo kampus.
          </li>
        </ul>
        <p>
          Penyedia tersebut hanya memproses data untuk menjalankan fitur bagimu, dan masing-masing terikat kebijakan privasinya
          sendiri. Hindari mengunggah data pribadi sensitif milikmu maupun orang lain (misalnya NIK, nomor rekening, atau data
          kesehatan) ke dalam materi.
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
          <li>Kata sandi disimpan dalam bentuk hash satu arah; sesi masuk memakai cookie yang tidak bisa dibaca skrip halaman.</li>
          <li>Data disimpan selama akunmu aktif. Materi yang kamu hapus ikut menghapus file unggahan dan turunannya.</li>
          <li>Catatan kenalan dari pengunjung yang tidak pernah membuat akun dihapus otomatis setelah 1 tahun; bila kamu membuat akun lalu menghapusnya, catatan kenalan itu ikut terhapus.</li>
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
          Kami memakai cookie sesi (wajib untuk tetap masuk), satu cookie sementara (maksimal 10 menit) saat kamu memilih Masuk
          dengan Google untuk mengamankan proses itu, dan penyimpanan lokal browser untuk pengaturan tampilan seperti tema
          dan ukuran teks. Tidak ada cookie iklan atau pelacak pihak ketiga.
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
