import Link from "next/link";
import type { Metadata } from "next";
import { LegalHeader, LegalSection, contactText } from "@/components/Legal";

export const metadata: Metadata = {
  title: "Ketentuan Layanan",
  description: "Aturan memakai mahasiswa.app: akun, penggunaan yang wajar, hak cipta materi, dan keterbatasan AI.",
  alternates: { canonical: "/ketentuan" },
};

/** Ketentuan Layanan. Singkat & jelas; perbarui tanggal berlaku bila isinya berubah. */
export default function TermsPage() {
  return (
    <article>
      <LegalHeader title="Ketentuan Layanan" updated="28 September 2026">
        Dengan mendaftar dan memakai mahasiswa.app, kamu menyetujui ketentuan berikut. Bacanya sebentar, kok.
      </LegalHeader>

      <LegalSection n={1} title="Layanan">
        <p>
          mahasiswa.app adalah platform belajar berbasis AI: kamu mengunggah materi kuliah, lalu AI membantu menyusun catatan
          per bab, flashcard, kuis, prediksi soal, mind map, dan menjawab pertanyaanmu. Saat ini layanan bisa dipakai gratis,
          dengan batas pemakaian AI harian yang wajar.
        </p>
      </LegalSection>

      <LegalSection n={2} title="Akun">
        <ul>
          <li>Satu akun untuk satu orang. Isi data dengan benar dan jaga kerahasiaan kata sandimu.</li>
          <li>Kamu bertanggung jawab atas aktivitas di akunmu. Bila curiga akunmu dipakai orang lain, segera ganti kata sandi.</li>
          <li>Pengguna di bawah 18 tahun memakai layanan dengan izin orang tua atau wali.</li>
        </ul>
      </LegalSection>

      <LegalSection n={3} title="Penggunaan yang wajar">
        <p>mahasiswa.app dibuat untuk membantumu memahami materi, bukan untuk mengerjakan tugas atau ujian atas namamu. Kamu setuju untuk tidak:</p>
        <ul>
          <li>Memakainya untuk menyontek saat ujian berlangsung atau melanggar aturan akademik kampusmu.</li>
          <li>Mengunggah konten yang melanggar hukum, pornografi, ujaran kebencian/SARA, atau data pribadi orang lain tanpa izin.</li>
          <li>Mengganggu sistem: spam, bot, mengakali batas pemakaian, atau &ldquo;menggiling&rdquo; XP dengan cara curang.</li>
        </ul>
        <p>Pelanggaran bisa membuat akunmu diblokir sementara atau permanen.</p>
      </LegalSection>

      <LegalSection n={4} title="Materi & hak cipta">
        <ul>
          <li>Materi yang kamu unggah tetap milikmu atau pemegang haknya. Unggah hanya materi yang boleh kamu pakai untuk belajar.</li>
          <li>Kamu mengizinkan kami memproses materi itu (termasuk lewat penyedia AI) semata untuk menjalankan fitur bagimu.</li>
          <li>Saat membagikan catatan lewat tautan, pastikan kamu tidak melanggar hak cipta dosen, penerbit, atau pihak lain.</li>
        </ul>
      </LegalSection>

      <LegalSection n={5} title="Keterbatasan AI">
        <ul>
          <li>AI bisa keliru. Periksa kembali dengan materi dari dosen, dan gunakan &ldquo;Laporkan kesalahan&rdquo; bila menemukan yang salah.</li>
          <li>Prediksi soal ujian adalah latihan berdasarkan pola materi, <b>bukan bocoran atau jaminan</b> soal yang akan keluar.</li>
          <li>Nilai dan masukan dari AI adalah bantuan belajar, bukan penilaian resmi.</li>
        </ul>
      </LegalSection>

      <LegalSection n={6} title="Ketersediaan layanan">
        <p>
          Layanan diberikan sebagaimana adanya. Fitur bisa berubah, dan layanan sesekali bisa terganggu. Kami berusaha menjaga
          datamu tetap aman, tetapi simpan juga salinan materi penting di perangkatmu sendiri.
        </p>
      </LegalSection>

      <LegalSection n={7} title="Berhenti memakai">
        <p>
          Kamu bisa berhenti kapan saja dan menghapus akun beserta seluruh datanya lewat Profil → Hapus akun. Cara kami
          memperlakukan datamu dijelaskan di{" "}
          <Link href="/privasi" className="font-semibold text-primary hover:underline">
            Kebijakan Privasi
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection n={8} title="Hukum & kontak">
        <p>
          Ketentuan ini tunduk pada hukum Republik Indonesia. Bila ketentuan berubah, versi terbaru tampil di halaman ini.
          Pertanyaan bisa disampaikan lewat {contactText()}.
        </p>
      </LegalSection>
    </article>
  );
}
