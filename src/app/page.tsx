import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import Link from "next/link";
import { headers } from "next/headers";
import { ChevronDown, Mail, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { INSTAGRAM, LOCATION, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SUPPORT_EMAIL, siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ClosingScene, FormatBadge, type FormatKind } from "@/components/landing/Art";
import { CloudEdge } from "@/components/landing/Clouds";
import { HeroScene } from "@/components/landing/HeroScene";
import { LandingNav } from "@/components/landing/LandingNav";
import { LightOnly } from "@/components/landing/LightOnly";
import { NotesScene, PersonalScene, PracticeScene } from "@/components/landing/Scenes";
import { MahaRig } from "@/components/MahaRig";

// Judul landing memakai font tebal ala Duolingo (pemilik: "duolingo punya font khusus buat headernya, tidak pake font
// rounded itu full"). Feather Bold milik Duolingo berbayar; padanan gratis terdekat = Rubik 800 (sudut sedikit membulat,
// tidak bulat penuh). Dimuat HANYA di landing (next/font per komponen); aplikasi tetap Quicksand untuk judul.
const landingFont = Rubik({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-landing-face" });

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  // Next selalu merender canonical root tanpa garis miring ("https://mahasiswa.app") apa pun nilainya;
  // Google menganggapnya sama dengan "https://mahasiswa.app/", jadi biarkan relatif seperti halaman lain.
  alternates: { canonical: "/" },
};

// Pita di bawah hero (seperti deretan kursus Duolingo): sumber materi yang bisa diunggah. Lencananya gambar datar berwarna
// (FormatBadge), bukan ikon garis: ikon garis dalam kotak redup dinilai pemilik "aneh"; tanpa pita sama sekali "jadi sepi".
const FORMATS: { kind: FormatKind; label: string; short?: string }[] = [
  { kind: "pdf", label: "PDF" },
  { kind: "word", label: "Word" },
  { kind: "ppt", label: "PowerPoint", short: "PPT" },
  { kind: "foto", label: "Foto catatan", short: "Foto" },
  { kind: "youtube", label: "YouTube" },
  { kind: "teks", label: "Teks" },
];

// Daftar ini juga jadi FAQPage di JSON-LD, jadi jawabannya harus berdiri sendiri tanpa konteks halaman.
// Jangan meniru daftar/urutan FAQ pelajarin.ai (versi 8 pertanyaan dengan urutan mereka ditolak: "terlalu plagiat");
// tata letak bagian FAQ (dua kolom, kartu bergaris) juga sudah disetujui, jangan diubah.
const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: `Apa itu ${SITE_NAME}?`,
    a: `${SITE_NAME} adalah aplikasi belajar berbasis AI untuk mahasiswa semua jurusan. Kamu mengunggah materi kuliah, lalu AI menyusun catatan per bab, kuis, flashcard, dan prediksi soal ujian untuk persiapan UTS dan UAS.`,
  },
  { q: "Apakah gratis?", a: "Ya, kamu bisa mendaftar dan memakai semua fitur tanpa kartu kredit." },
  {
    q: "Format file apa saja yang didukung?",
    a: "PDF, Word (DOCX), PowerPoint (PPTX), teks (TXT/MD), dan foto/scan (JPG, PNG) hingga 100 MB. Tulisan di foto dan PDF hasil scan juga bisa dibaca. Kamu juga bisa menempel tautan video YouTube yang punya subtitle.",
  },
  // Menggantikan "Apa bedanya dengan chatbot AI biasa?" (pemilik: "tidak relevan"). FAQ landing = mendorong pendaftaran:
  // tiap jawaban menghilangkan keraguan, jangan memasang pertanyaan yang membuat ragu ("Apakah catatan AI selalu benar?" ditolak keras)
  {
    q: "Bagaimana cara mulainya?",
    a: "Daftar gratis, lalu upload satu materi kuliahmu. AI menyusun catatan per bab, kuis, dan flashcard dari materi itu. Tidak perlu menginstal apa pun.",
  },
  { q: "Bisa dipakai di HP?", a: "Bisa. Tampilannya menyesuaikan HP, tablet, dan laptop, dan bisa ditambahkan ke layar utama seperti aplikasi." },
  {
    q: "Apakah data saya aman?",
    a: "Materimu hanya bisa dilihat akunmu sendiri, kecuali kamu membagikannya lewat tautan. Isinya diproses penyedia AI hanya untuk membuat catatan & soalmu, tidak dijual, dan bisa kamu hapus kapan saja (termasuk hapus akun).",
    link: { href: "/privasi", label: "Baca Kebijakan Privasi" },
  },
];

function SectionHead({ title, desc }: { title: string; desc?: string }) {
  return (
    // HP & tablet: di tengah seperti judul bagian lain (hero, Feature, CTA); desktop: rata kiri di kolomnya
    <div data-reveal className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
      <h2 className="text-balance text-[28px] leading-tight text-primary sm:text-[34px] lg:text-[38px] xl:text-[42px]">{title}</h2>
      {desc && <p className="mt-3 text-[15.5px] leading-relaxed text-muted sm:text-[16.5px]">{desc}</p>}
    </div>
  );
}

/** Bagian gaya Duolingo: judul oranye + satu paragraf di satu sisi, ilustrasi di sisi lain (`flip` = ilustrasi di kiri).
 *  HP: ilustrasi di atas, teks di tengah. Sengaja tanpa daftar, lencana, atau tiruan tampilan aplikasi.
 *  Desktop: ilustrasi menempel ke tepi LUAR kolom (bukan di tengah kolomnya) dan kolom selebar max-w-6xl. */
function Feature({ id, title, desc, note, scene, flip }: { id?: string; title: string; desc: string; note?: string; scene: React.ReactNode; flip?: boolean }) {
  return (
    <section id={id} className="scroll-mt-24 py-10 sm:py-14 lg:py-16">
      <div className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-7 px-5 lg:grid-cols-2">
        <div data-reveal className={cn("text-center lg:text-left", flip && "lg:order-2")}>
          <h2 className="text-balance text-[28px] leading-tight text-primary sm:text-[34px] lg:text-[38px] xl:text-[42px]">{title}</h2>
          <p className="mx-auto mt-4 max-w-[30rem] text-pretty text-[16px] leading-relaxed text-muted sm:text-[16.5px] lg:mx-0 lg:mt-5 lg:text-[17px]">{desc}</p>
          {note && <p className="mx-auto mt-3 max-w-[30rem] text-[13.5px] leading-relaxed text-muted lg:mx-0">{note}</p>}
        </div>
        <div data-reveal className={cn("order-first mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:order-none lg:max-w-[460px]", flip ? "lg:ml-0 lg:mr-auto" : "lg:ml-auto lg:mr-0")}>
          {scene}
        </div>
      </div>
    </section>
  );
}

// Kaki halaman (di dalam blok penutup oranye, teks putih): judul kolom kapital kecil, tautan bergaris bawah saat disorot
const footHead = "text-[13px] font-bold uppercase tracking-[0.06em]";
const footList = "mt-4 space-y-2.5 text-[14px]";
const footLink = "underline-offset-4 hover:underline";

/** Ikon Instagram (lucide tidak lagi menyediakan ikon merek). */
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default async function Home() {
  const session = await getSession();
  // Halaman sama persis untuk yang sudah & belum masuk (permintaan pemilik): versi belum masuk (DUA tombol di hero) jadi
  // patokan, yang beda hanya tombol di header dan TUJUAN tombol. Belum masuk → daftar dulu (Google/email), kenalan
  // sesudahnya; /onboarding khusus link Instagram
  const cta = session ? "/dashboard" : "/register";
  const ctaLabel = "Mulai Belajar Gratis";
  const nonce = (await headers()).get("x-nonce"); // skrip inline JSON-LD butuh nonce CSP (src/proxy.ts)

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      // WebSite = sumber "nama situs" yang ditampilkan Google di atas judul hasil pencarian.
      { "@type": "WebSite", name: SITE_NAME, alternateName: ["mahasiswa.app", "Mahasiswa App"], url: siteUrl(), inLanguage: "id" },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: siteUrl(),
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: "id",
        description: "Platform belajar AI untuk mahasiswa semua jurusan: catatan per bab, kuis, flashcard, mind map, dan prediksi soal ujian dari materimu sendiri.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
      },
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: siteUrl(),
        logo: `${siteUrl()}/icon-512.png`,
        email: SUPPORT_EMAIL,
        address: { "@type": "PostalAddress", addressLocality: LOCATION.city, addressRegion: LOCATION.region, addressCountry: "ID" },
        sameAs: [INSTAGRAM.url],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <div className={cn("landing-type min-h-dvh bg-card", landingFont.variable)}>
      <LightOnly />
      <ScrollReveal />
      <script type="application/ld+json" nonce={nonce ?? undefined} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <LandingNav signedIn={!!session} />

      {/* Hero: ilustrasi di kiri (Maha v7 muncul dari buku pop-up, HeroScene), di kanan judul di tengah + dua tombol
          bertumpuk sama lebar, tampil juga saat sudah masuk (JANGAN dijadikan satu tombol: pemilik marah saat "Saya sudah
          punya akun" dibuang). Di desktop tingginya = sisa layar pertama (header 82px + pita format ±70px). Judul sedang
          (30/34px, jangan diperbesar: versi 42–54px ditolak "kebesaran, kaya PPT"). */}
      <section className="mx-auto grid max-w-6xl items-center gap-x-8 gap-y-4 px-5 pb-10 pt-1 sm:pb-12 lg:min-h-[min(calc(100dvh_-_152px),640px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-6">
        <div className="mx-auto w-full max-w-[330px] sm:max-w-[430px] lg:max-w-[500px]">
          <HeroScene />
        </div>
        <div className="mx-auto flex w-full max-w-[30rem] flex-col items-center text-center">
          <h1 className="fade-up text-balance text-[30px] leading-[1.15] sm:text-[34px]">
            <span className="text-primary">Pahami</span> materi kuliahmu, bukan sekadar hafal.
          </h1>
          {/* Tanpa janji waktu/hasil ("sampai siap UTS", "dalam hitungan menit" dibuang: kesannya seperti situs penipuan).
              HP: versi pendek supaya tombol tidak terdorong ke bawah layar */}
          <p className="fade-up mt-4 text-pretty text-[16px] leading-relaxed text-muted" style={{ animationDelay: "70ms" }}>
            <span className="sm:hidden">Upload materimu. AI menyusunnya jadi catatan per bab, kuis, dan flashcard.</span>
            <span className="hidden sm:inline">
              Upload slide, PDF, atau foto catatan. AI menyusunnya jadi catatan per bab, lalu kamu berlatih lewat kuis dan flashcard untuk UTS dan UAS.
            </span>
          </p>
          <div className="pop-in mt-7 flex w-full max-w-[330px] flex-col gap-3" style={{ animationDelay: "160ms" }}>
            {/* Tanpa ikon panah, sama seperti tombol header & penutup (pemilik: tombol ber-"->" "aneh banget") */}
            <Link href={cta} className="btn-3d inline-flex items-center justify-center rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-on-primary transition hover:brightness-105">
              {ctaLabel}
            </Link>
            <Link href={session ? "/dashboard" : "/login"} className="btn-3d-line inline-flex items-center justify-center rounded-2xl border-2 border-line bg-card px-5 py-3 text-base font-semibold transition-colors hover:border-primary/50">
              Saya sudah punya akun
            </Link>
          </div>
        </div>
      </section>

      {/* Pita format materi. HP: tiga per baris dengan label pendek; kolomnya selebar isi (w-fit + auto) dan itemnya rata
          kiri supaya lencana segaris lurus ke bawah */}
      <div className="border-y-2 border-line">
        <ul
          aria-label="Format materi yang didukung"
          className="mx-auto grid w-fit max-w-6xl grid-cols-[repeat(3,auto)] justify-items-start gap-x-3 gap-y-3 px-5 py-4 min-[360px]:gap-x-6 min-[400px]:gap-x-8 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center lg:justify-between"
        >
          {FORMATS.map((f) => (
            <li key={f.kind} className="flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-[0.06em] text-muted sm:gap-2.5 sm:text-[13px]">
              <FormatBadge kind={f.kind} className="h-[34px] w-8" />
              {f.short ? (
                <>
                  <span className="sm:hidden">{f.short}</span>
                  <span className="hidden sm:inline">{f.label}</span>
                </>
              ) : (
                f.label
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Empat bagian fitur selang-seling dengan bentuk yang sama (judul + satu paragraf, ilustrasi di sisi lain).
          Teksnya menjelaskan apa yang dilakukan aplikasi, bukan janji hasil/waktu. "Siap UTS & UAS" = momen warna:
          blok jingga dengan tepi awan berlapis (referensi pemilik), Maha `exam` naik dari balik awan putih. */}
      <div className="pt-4 sm:pt-6">
        <Feature
          id="cara-kerja"
          scene={<NotesScene />}
          title="Upload materi, jadi catatan per bab"
          desc="AI membagi materimu jadi beberapa bab. Tiap bab menjelaskan istilahnya dulu, lalu memberi contoh dengan bahasa yang lugas."
        />
        <Feature
          flip
          id="fitur"
          scene={<PracticeScene />}
          title="Belajar aktif, bukan cuma baca ulang"
          desc="Membaca berkali-kali jarang membuat paham. Di sini kamu menjawab kuis dan mengulang lewat flashcard. Masih bingung? Lihat gambaran besarnya di mind map atau tanya AI di tiap bab."
        />
      </div>

      <section id="ujian" className="scroll-mt-24 pt-6 sm:pt-10">
        <CloudEdge bg="var(--card)" layers={["var(--primary-soft)", "var(--flat-orange)", "var(--primary-solid)"]} />
        <div className="relative overflow-hidden bg-[var(--primary-solid)] text-on-primary">
          <div className="mx-auto grid max-w-6xl items-center gap-x-16 px-5 lg:grid-cols-2">
            <div data-reveal className="pb-2 pt-6 text-center sm:pt-8 lg:pb-20 lg:pt-12 lg:text-left">
              <h2 className="text-balance text-[28px] leading-tight text-white sm:text-[34px] lg:text-[38px] xl:text-[42px]">Siap UTS &amp; UAS</h2>
              <p className="mx-auto mt-4 max-w-[30rem] text-pretty text-[16px] leading-relaxed text-white sm:text-[16.5px] lg:mx-0 lg:mt-5 lg:text-[17px]">
                Upload soal ujian tahun lalu. AI membaca polanya, lalu menyusun prediksi soal lengkap dengan kunci jawaban untuk kamu latih.
              </p>
              <p className="mx-auto mt-3 max-w-[30rem] text-[13.5px] leading-relaxed text-white/85 lg:mx-0">
                Prediksi dibuat dari pola soal dan materimu, bukan bocoran soal.
              </p>
            </div>
            {/* Maha naik dari balik awan (rig `pop`, mulai saat terlihat). Awan di bawah blok naik ±(118·s) px ke dalam blok
                dan hanya menutup perut bawah Maha: wajah & lembar ujiannya tetap terlihat. */}
            <div aria-hidden className="relative mx-auto h-[230px] w-[230px] self-end sm:h-[290px] sm:w-[290px] lg:ml-auto lg:mr-6 lg:h-[340px] lg:w-[340px]">
              <div className="absolute inset-x-0 bottom-[22px] sm:bottom-[32px] lg:bottom-[42px]">
                <MahaRig pose="exam" className="w-full" />
              </div>
            </div>
          </div>
        </div>
        <CloudEdge bg="transparent" className="relative z-10 -mt-[calc(118px*var(--s))]" layers={["var(--primary-soft)", "var(--card)"]} />
      </section>

      <div className="pb-4 sm:pb-6">
        <Feature
          flip
          scene={<PersonalScene />}
          title="AI yang kenal cara belajarmu"
          desc="Jawab beberapa pertanyaan singkat saat mendaftar. Setelah itu contoh, gaya penjelasan, dan bentuk soal menyesuaikan jurusan dan caramu belajar, dari kedokteran sampai sastra."
        />
      </div>

      {/* FAQ. Lebar kolomnya sama dengan bagian di atasnya (max-w-6xl) supaya tepi kiri semua judul segaris */}
      <section id="faq" className="scroll-mt-24 pb-16 pt-10 sm:pb-24 sm:pt-14">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead title="Pertanyaan yang sering ditanyakan" desc="Hal-hal yang biasanya ditanyakan pengguna baru." />
          </div>
          <div>
            <div data-reveal="stagger" className="space-y-3">
              {FAQS.map((f) => (
                <details key={f.q} className="group rounded-2xl border-2 border-line bg-paper px-5 py-4 open:border-primary/40">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
                  </summary>
                  <div className="faq-answer">
                    <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
                    {f.link && (
                      <Link href={f.link.href} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
                        {f.link.label}
                      </Link>
                    )}
                  </div>
                </details>
              ))}
            </div>
            <p data-reveal className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-primary-soft px-5 py-3.5 text-sm">
              <span className="text-muted">Pertanyaan lain?</span>
              <Link href="/bantuan" className="font-semibold text-primary hover:underline">Buka Pusat Bantuan</Link>
            </p>
          </div>
        </div>
      </section>

      {/* Penutup meniru bentuk Duolingo: ajakan terakhir di atas latar halaman (judul & tombol oranye), lalu adegan cekungan
          (ClosingScene: maskot + benda aplikasi di dalam lekukan tepi atas blok oranye), lalu kaki halaman di blok oranye.
          Oranye = --primary-solid di kedua tema (label putih ±5:1). Blok kaki halaman `relative` + -mt-0.5 supaya MENIMPA
          2px tepi bawah gambar: sambungannya tidak pernah terlihat sebagai garis (pernah terjadi di layar berskala 125%). */}
      <section className="px-5 text-center">
        <div data-reveal className="mx-auto max-w-2xl">
          <h2 className="text-balance text-[28px] leading-tight text-primary sm:text-[36px] xl:text-[42px]">Mulai dari satu materi hari ini.</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15.5px] leading-relaxed text-muted sm:text-[16.5px]">
            Pilih materi yang paling bikin pusing, lalu baca catatan per babnya pelan-pelan.
          </p>
          {/* Label sama dengan tombol hero (satu aksi, satu label). Tanpa ikon panah dan tanpa baris "Gratis · Tanpa kartu
              kredit…" di bawahnya (dibuang atas permintaan pemilik) */}
          <Link href={cta} className="btn-3d mt-7 inline-flex items-center rounded-2xl bg-primary px-8 py-4 text-lg font-semibold text-on-primary transition hover:brightness-105">
            {ctaLabel}
          </Link>
        </div>
      </section>
      <ClosingScene />
      <div className="relative -mt-0.5 bg-primary text-on-primary [&_:focus-visible]:outline-on-primary">
      {/* Selebar bilah nav paling atas (max-w-[110rem], lg:px-16) supaya logo footer sejajar logo nav; 4 kolom sama lebar.
          HP: Produk & Legal berdampingan */}
      <footer>
        <div className="mx-auto max-w-[110rem] px-5 pb-8 lg:px-16">
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 pt-6 sm:pt-8 lg:grid-cols-4">
            <div className="col-span-2 lg:col-span-1">
              <Logo inverse />
              <p className="mt-3 max-w-xs text-[14px] leading-relaxed">Teman belajar AI untuk mahasiswa Indonesia.</p>
              <a
                href={INSTAGRAM.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-full border-2 border-on-primary/45 px-3.5 py-1.5 text-sm font-semibold transition-colors hover:bg-on-primary/15"
              >
                <InstagramIcon className="size-[18px]" />
                <span className="sr-only">Instagram</span>
                {INSTAGRAM.handle}
              </a>
            </div>
            <nav aria-label="Produk">
              <p className={footHead}>Produk</p>
              <ul className={footList}>
                <li><a href="#cara-kerja" className={footLink}>Cara Kerja</a></li>
                <li><a href="#fitur" className={footLink}>Fitur</a></li>
                <li><a href="#ujian" className={footLink}>Soal Ujian</a></li>
                <li><a href="#faq" className={footLink}>FAQ</a></li>
                <li><Link href="/bantuan" className={footLink}>Pusat Bantuan</Link></li>
                <li><Link href="/tentang" className={footLink}>Tentang</Link></li>
              </ul>
            </nav>
            <nav aria-label="Legal">
              <p className={footHead}>Legal</p>
              <ul className={footList}>
                <li><Link href="/ketentuan" className={footLink}>Ketentuan Layanan</Link></li>
                <li><Link href="/privasi" className={footLink}>Kebijakan Privasi</Link></li>
              </ul>
            </nav>
            <div className="col-span-2 lg:col-span-1">
              <p className={footHead}>Hubungi Kami</p>
              <ul className={footList}>
                <li>
                  <a href={`mailto:${SUPPORT_EMAIL}`} className={cn(footLink, "inline-flex items-center gap-2.5")}>
                    <Mail className="size-4 shrink-0" strokeWidth={1.8} />
                    {SUPPORT_EMAIL}
                  </a>
                </li>
                {/* Dua baris seperti alamat (kota / provinsi) supaya tidak terlipat sembarangan di kolom sempit */}
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-[3px] size-4 shrink-0" strokeWidth={1.8} />
                  <span>
                    {LOCATION.city},
                    <br />
                    {LOCATION.region}
                  </span>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-12 border-t border-on-primary/25 pt-6 text-center text-[13.5px]">
            © {new Date().getFullYear()} mahasiswa.app. Seluruh hak cipta dilindungi.
          </p>
        </div>
      </footer>
      </div>
    </div>
  );
}
