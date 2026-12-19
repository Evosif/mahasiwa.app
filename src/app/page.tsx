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
import { FormatBadge, type FormatKind } from "@/components/landing/Art";
import { LandingNav } from "@/components/landing/LandingNav";
import { LightOnly } from "@/components/landing/LightOnly";
import { HeroGrow } from "@/components/landing/HeroGrow";
import { ExamMaha, HeadMaha, HeroMaha } from "@/components/landing/PosterMaha";
import { ShelfScene } from "@/components/landing/ShelfScene";
import { ExamCards, PracticeArt, UnderstandArt, UploadArt } from "@/components/landing/TileArt";

// Judul landing memakai font tebal ala Duolingo (pemilik: "duolingo punya font khusus buat headernya, tidak pake font
// rounded itu full"). Feather Bold milik Duolingo berbayar; padanan gratis terdekat = Rubik 800. Dimuat HANYA di landing.
const landingFont = Rubik({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-landing-face" });

export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  // Next selalu merender canonical root tanpa garis miring ("https://mahasiswa.app") apa pun nilainya;
  // Google menganggapnya sama dengan "https://mahasiswa.app/", jadi biarkan relatif seperti halaman lain.
  alternates: { canonical: "/" },
};

/*
 * Landing v9 (2026-12-19), gaya POSTER dari moodboard pemilik: panel warna solid besar (aplikasi mood oranye/hijau),
 * karakter raksasa yang memenuhi bingkai (kucing hitam di kuning, rubah Poki), tulisan kapital super tebal, pil pilihan,
 * ubin bento berwarna (halaman recap), Maha dalam pose berbeda di tiap panel (lembar karakter). Tanpa garis pemisah dan
 * tanpa tepi awan (v8 ditolak: "terlalu sama dengan Duolingo", "terlalu fokus improve yang lama"). Teks menjelaskan apa
 * yang dilakukan aplikasi, tanpa janji waktu/hasil ("jangan banyak promise").
 */

// Pil format materi di hero (seperti pil pilihan di aplikasi mood); menggantikan pita bergaris ala Duolingo.
const FORMATS: { kind: FormatKind; label: string; short?: string }[] = [
  { kind: "pdf", label: "PDF" },
  { kind: "word", label: "Word" },
  { kind: "ppt", label: "PowerPoint" },
  // HP: "Foto" saja supaya enam pil muat dua baris (dulu "Teks" turun sendirian ke baris ketiga)
  { kind: "foto", label: "Foto catatan", short: "Foto" },
  { kind: "youtube", label: "YouTube" },
  { kind: "teks", label: "Teks" },
];

// "Cara kerjanya": ilustrasi langsung di latar halaman, tanpa kotak atau latar (pemilik 2026-12-19: ubin pastel bergaris
// tegas, ubin putih bertepi warna, dan gumpalan warna di belakang ilustrasi kurang disukai). Warna nomor beragam seperti
// ubin "Jenis ujian". Tiap langkah satu hal yang memang ada di aplikasi.
const STEPS: { n: string; title: string; desc: string; art: React.ReactNode; deep: string }[] = [
  {
    n: "1",
    title: "Upload materi",
    desc: "PDF, Word, PowerPoint, foto catatan, teks, atau tautan YouTube.",
    art: <UploadArt />,
    deep: "var(--flat-blue-deep)",
  },
  {
    n: "2",
    title: "Pahami per bab",
    desc: "Tiap bab menjelaskan istilahnya dulu, lalu contohnya. Lihat gambaran besar di mind map atau tanya AI.",
    art: <UnderstandArt />,
    deep: "var(--flat-amber-deep)",
  },
  {
    n: "3",
    title: "Latihan & ulangi",
    desc: "Kuis, flashcard, dan ringkasan kilat dari materi yang sama.",
    art: <PracticeArt />,
    deep: "var(--flat-green-deep)",
  },
];

// Contoh jawaban Kenalan (pilihan yang memang ada di onboarding), tampil sebagai pil seperti di aplikasi mood.
const ANSWERS = ["Teknik & IT", "Semester 3–4", "Langkah demi langkah", "Contoh sehari-hari", "Santai kayak teman", "Pilihan ganda"];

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
    // HP & tablet: di tengah; desktop: rata kiri di kolomnya
    <div data-reveal className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
      <h2 className="poster-title text-balance text-[28px] text-primary sm:text-[34px] lg:text-[38px]">{title}</h2>
      {desc && <p className="mt-3 text-[15.5px] leading-relaxed text-muted sm:text-[16.5px]">{desc}</p>}
    </div>
  );
}

/** Panel poster: blok warna solid membulat selebar konten, isinya di atas maskot raksasa yang terpotong tepi panel. */
const panel = "relative mx-auto max-w-[1320px] overflow-hidden rounded-[32px] sm:rounded-[44px]";
const panelWrap = "px-3 sm:px-5 lg:px-8";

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
  // patokan, yang beda hanya tombol di header dan TUJUAN tombol.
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

      {/* Hero = panel jingga besar (hampir selebar layar saat dibuka, menyusut saat digulir: HeroGrow): judul kapital tebal
          tanpa paragraf sub-judul, dua tombol bertumpuk (JANGAN dijadikan satu: pemilik marah saat
          "Saya sudah punya akun" dibuang), pil format materi, dan Maha raksasa menyapa dari pojok kanan bawah (adegan
          `hello`, mata mengikuti kursor). */}
      <HeroGrow className="hero-grow">
        <div className="hero-panel relative mx-auto flex overflow-hidden bg-[var(--primary-solid)] text-white">
          {/* Teks, tombol & pil selalu rata tengah. Desktop: panel dibagi dua, teks di tengah bagian kiri, Maha di tengah
              bagian kanan; HP & tablet: teks di tengah ruang di atas Maha, Maha di tengah bawah */}
          <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 pb-[min(78vw,330px)] pt-9 text-center sm:px-12 sm:pb-[320px] sm:pt-14 lg:w-1/2 lg:px-10 lg:py-14">
            <h1 className="poster-title fade-up text-balance text-[26px] sm:text-[34px] lg:text-[38px]">
              <span className="text-[var(--flat-amber)]">Pahami</span> materi kuliahmu, bukan sekadar hafal.
            </h1>
            {/* Dua tombol sebaris & ringkas mulai sm; HP bertumpuk (tidak muat sebaris di 390px) */}
            <div className="pop-in mt-7 flex w-full max-w-[330px] flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center sm:gap-3" style={{ animationDelay: "120ms" }}>
              {/* Tanpa ikon panah (pemilik: tombol ber-"->" "aneh banget") */}
              <Link href={cta} className="hero-cta inline-flex items-center justify-center rounded-2xl bg-white px-5 py-2.5 text-[15px] font-bold text-primary-ink">
                {ctaLabel}
              </Link>
              <Link
                href={session ? "/dashboard" : "/login"}
                className="press inline-flex items-center justify-center rounded-2xl border-2 border-white/60 px-5 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                Saya sudah punya akun
              </Link>
            </div>
            <ul aria-label="Format materi yang didukung" className="mt-8 flex max-w-[34rem] flex-wrap justify-center gap-2">
              {FORMATS.map((f) => (
                <li key={f.kind} className="inline-flex items-center gap-2 rounded-full bg-black/15 py-1.5 pl-1.5 pr-3.5 text-[13px] font-bold">
                  <span className="grid size-7 place-items-center rounded-full bg-white">
                    <FormatBadge kind={f.kind} className="h-[20px] w-[19px]" />
                  </span>
                  {f.short ? (
                    <>
                      <span className="sm:hidden">{f.short}</span>
                      <span className="max-sm:hidden">{f.label}</span>
                    </>
                  ) : (
                    f.label
                  )}
                </li>
              ))}
            </ul>
          </div>
          <HeroMaha className="-bottom-3 left-1/2 w-[min(96vw,420px)] -translate-x-[42%] sm:w-[330px] sm:-translate-x-[40%] lg:left-[calc(75%-230px)] lg:w-[460px] lg:translate-x-0 xl:left-[calc(75%-270px)] xl:w-[540px]" />
        </div>
      </HeroGrow>

      {/* Cara kerjanya: tiga langkah (ilustrasi + nomor & judul + satu baris). Desktop berjajar; HP & tablet kecil satu baris
          per langkah dengan ilustrasi kecil di kiri, supaya tidak memakan beberapa layar */}
      <section id="cara-kerja" className={cn(panelWrap, "scroll-mt-24 pb-6 pt-16 sm:pt-20")}>
        <h2 data-reveal className="poster-title text-center text-[28px] text-primary sm:text-[38px] lg:text-[44px]">
          Ubah Materi Jadi Nilai A+
        </h2>
        <ol data-reveal="stagger" className="mx-auto mt-8 grid max-w-[1180px] gap-7 px-2 sm:mt-12 sm:gap-8 md:grid-cols-3 md:gap-8 lg:gap-14">
          {STEPS.map((s) => (
            <li key={s.n} className="flex items-center gap-5 sm:gap-7 md:flex-col md:items-stretch md:gap-0 md:text-center">
              <div className="w-[132px] shrink-0 sm:w-[190px] md:mx-auto md:w-full md:max-w-[300px]">{s.art}</div>
              <div className="min-w-0 md:mt-6">
                <h3 className="poster-title flex items-center gap-2.5 text-[19px] text-ink sm:text-[22px] md:justify-center md:text-[24px]">
                  <span
                    aria-hidden
                    className="font-landing grid size-8 shrink-0 place-items-center rounded-full border-[3px] bg-card text-[15px] font-extrabold sm:size-9 sm:text-[17px]"
                    style={{ color: s.deep, borderColor: s.deep, boxShadow: `0 3px 0 ${s.deep}` }}
                  >
                    {s.n}
                  </span>
                  <span className="sr-only">Langkah {s.n}: </span>
                  {s.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted sm:text-[15px] md:mx-auto md:max-w-[19rem]">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Poster Ujian: panel navy (warna topi Maha), Maha raksasa mengangkat lembar ujian naik dari tepi bawah panel */}
      <section id="ujian" className={cn(panelWrap, "scroll-mt-24 py-6 sm:py-8")}>
        <div className={cn(panel, "bg-[var(--maha-cap)] text-white")}>
          <div data-reveal className="relative z-10 max-w-[38rem] px-6 pb-[250px] pt-10 sm:px-12 sm:pb-[330px] sm:pt-14 lg:pb-20 lg:pl-16 lg:pt-20">
            <h2 className="poster-title text-balance text-[30px] sm:text-[40px] lg:text-[46px]">
              Siap <span className="text-[var(--flat-amber)]">UTS &amp; UAS</span>
            </h2>
            <p className="mt-5 max-w-[32rem] text-pretty text-[16px] leading-relaxed sm:text-[17px]">
              Upload soal ujian tahun lalu. AI membaca polanya, lalu menyusun prediksi soal lengkap dengan kunci jawaban untuk kamu latih.
            </p>
            <p className="mt-3 max-w-[32rem] text-[13.5px] leading-relaxed text-white/75">Prediksi dibuat dari pola soal dan materimu, bukan bocoran soal.</p>
          </div>
          <ExamCards className="pointer-events-none absolute bottom-5 left-1 w-[150px] sm:bottom-8 sm:left-8 sm:w-[220px] lg:hidden xl:bottom-auto xl:left-auto xl:right-[400px] xl:top-12 xl:block xl:w-[230px]" />
          <ExamMaha className="-bottom-10 -right-4 w-[240px] sm:right-2 sm:w-[330px] lg:right-12 lg:w-[400px]" />
        </div>
      </section>

      {/* Poster "AI yang kenal cara belajarmu": panel hijau, kepala Maha raksasa dari kiri bawah, pil contoh jawaban
          Kenalan (seperti pil suasana hati di aplikasi mood) */}
      <section id="fitur" className={cn(panelWrap, "scroll-mt-24 py-6 sm:py-8")}>
        <div className={cn(panel, "bg-[var(--success-solid)] text-white")}>
          <div data-reveal className="relative z-10 px-6 pb-[250px] pt-10 sm:px-12 sm:pb-[330px] sm:pt-14 lg:ml-auto lg:max-w-[36rem] xl:max-w-[40rem] lg:pb-20 lg:pr-16 lg:pt-20">
            <h2 className="poster-title text-balance text-[30px] sm:text-[40px] lg:text-[46px]">AI yang kenal cara belajarmu</h2>
            <p className="mt-5 max-w-[32rem] text-pretty text-[16px] leading-relaxed sm:text-[17px]">
              Jawab beberapa pertanyaan singkat saat mendaftar. Contoh, gaya penjelasan, dan bentuk soal lalu menyesuaikan jurusan dan caramu belajar.
            </p>
            <ul aria-label="Contoh jawaban saat mendaftar" className="mt-7 flex max-w-[34rem] flex-wrap gap-2">
              {ANSWERS.map((a, i) => (
                <li
                  key={a}
                  className={cn("rounded-full px-4 py-2 text-[13.5px] font-bold", i === 2 ? "bg-[var(--flat-amber)] text-[var(--maha-ink)]" : "bg-white/15 text-white")}
                >
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <HeadMaha className="-bottom-16 left-1/2 w-[250px] -translate-x-1/2 sm:w-[330px] lg:bottom-[-90px] lg:left-6 lg:w-[360px] lg:translate-x-0 xl:left-12 xl:w-[440px]" />
        </div>
      </section>

      {/* FAQ. Dua kolom (judul kiri, kartu kanan), tata letak yang sudah disetujui pemilik */}
      <section id="faq" className="scroll-mt-24 pb-16 pt-16 sm:pb-24 sm:pt-20">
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

      {/* Ajakan terakhir di atas latar halaman, lalu kaki halaman = panel jingga membulat (seperti panel poster) dengan
          Maha mengintip dari tepi atasnya dan benda belajar berdiri di tepi (ShelfScene). Pengganti cekungan ala Duolingo. */}
      <section className="px-5 text-center">
        <div data-reveal className="mx-auto max-w-2xl">
          <h2 className="poster-title text-balance text-[28px] text-primary sm:text-[36px] xl:text-[42px]">Mulai dari satu materi hari ini.</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15.5px] leading-relaxed text-muted sm:text-[16.5px]">
            Pilih materi yang paling bikin pusing, lalu baca catatan per babnya pelan-pelan.
          </p>
          <Link href={cta} className="btn-3d mt-7 inline-flex items-center rounded-2xl bg-primary px-8 py-4 text-lg font-semibold text-on-primary transition hover:brightness-105">
            {ctaLabel}
          </Link>
        </div>
      </section>
      {/* --s = skala adegan rak per lebar layar. Panel selebar bilah nav dikurangi tepi halaman (110rem − 2 × 2rem) dan
          padding dalam lg:px-8, jadi logo footer tetap sejajar logo nav (lg:px-16). */}
      <div className="overflow-x-clip px-3 pb-3 pt-[calc(230px*var(--s))] [--s:0.55] sm:px-5 sm:pb-5 sm:[--s:0.75] lg:px-8 lg:pb-8 lg:[--s:0.9] xl:[--s:1]">
      <div className="relative mx-auto max-w-[calc(110rem-4rem)] rounded-[32px] bg-primary text-on-primary sm:rounded-[44px] [&_:focus-visible]:outline-on-primary">
      <ShelfScene className="pointer-events-none absolute bottom-[calc(100%-30px*var(--s))] left-1/2 block h-auto w-[calc(960px*var(--s))] max-w-none -translate-x-1/2 select-none" />
      {/* 4 kolom sama lebar. HP: Produk & Legal berdampingan */}
      <footer>
        <div className="px-5 pb-8 sm:px-7 lg:px-8">
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 pt-14 sm:pt-16 lg:grid-cols-4">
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
    </div>
  );
}
