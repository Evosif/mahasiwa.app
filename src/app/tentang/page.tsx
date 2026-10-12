import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { LandingNav } from "@/components/landing/LandingNav";
import { ArticleBody } from "@/app/bantuan/ArticleBody";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Tentang mahasiswa.app & Pendirinya",
  description:
    "Dibuat oleh Muhammad Adiyaksa, mahasiswa Teknologi Informasi UIN Palangka Raya — startup kecil dari Palangka Raya yang membantu mahasiswa memahami materi kuliah.",
  alternates: { canonical: "/tentang" },
};

const NAV = [
  { href: "/belajar", label: "Panduan Belajar" },
  { href: "/bantuan", label: "Pusat Bantuan" },
];

const BODY = `mahasiswa.app membantu mahasiswa dari semua jurusan memahami materi kuliahnya: materi apa pun — PDF, slide, foto catatan, tautan video, atau teks — diubah menjadi catatan per bab yang mudah dibaca, lalu dilengkapi kuis, flashcard, dan prediksi soal UTS/UAS. Tujuannya satu: benar-benar paham, bukan sekadar menghafal.

## Pendirinya

**Muhammad Adiyaksa** adalah mahasiswa program studi Teknologi Informasi di UIN Palangka Raya. mahasiswa.app lahir dari pengalamannya sendiri sebagai mahasiswa: materi menumpuk, ujian mendekat, dan membaca ulang catatan ternyata bukan cara belajar yang efektif. Ia membangun alat yang ia butuhkan sendiri — lalu membukanya untuk mahasiswa lain.

Ia juga pendiri [reelva.me](https://reelva.me), proyek AI dengan karakter dan identitas tersendiri yang sama-sama dibangun dari Palangka Raya.

## Dibangun dari Palangka Raya

mahasiswa.app dibangun dari Palangka Raya, Kalimantan Tengah — bukan dari kota besar. Produk yang bermanfaat untuk mahasiswa seluruh Indonesia bisa lahir dari mana saja, dan semoga ini menjadi buktinya.

Kalau kamu sedang belajar di kamar kos, perpustakaan kampusan, atau warung kopi di mana pun berada — semoga mahasiswa.app membuat malam belajarmu sedikit lebih ringan.`;

export default async function TentangPage() {
  const session = await getSession();
  const nonce = (await headers()).get("x-nonce"); // skrip inline JSON-LD butuh nonce CSP (src/proxy.ts)
  const base = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: "Tentang mahasiswa.app",
        url: `${base}/tentang`,
        inLanguage: "id",
        mainEntity: { "@id": `${base}/tentang#pendiri` },
      },
      {
        "@type": "Person",
        "@id": `${base}/tentang#pendiri`,
        name: "Muhammad Adiyaksa",
        jobTitle: "Pendiri",
        url: `${base}/tentang`,
        alumniOf: { "@type": "CollegeOrUniversity", name: "UIN Palangka Raya" },
        homeLocation: {
          "@type": "Place",
          address: { "@type": "PostalAddress", addressLocality: "Palangka Raya", addressRegion: "Kalimantan Tengah", addressCountry: "ID" },
        },
      },
      { "@type": "Organization", "@id": `${base}/tentang#mahasiswa-app`, name: "Mahasiswa.app", url: base, founder: { "@id": `${base}/tentang#pendiri` } },
      { "@type": "Organization", "@id": "https://reelva.me/#org", name: "Reelva", url: "https://reelva.me", founder: { "@id": `${base}/tentang#pendiri` } },
    ],
  };

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <script type="application/ld+json" nonce={nonce ?? undefined} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <LandingNav signedIn={!!session} links={NAV} label="Tautan situs" home={session ? "/dashboard" : "/"} theme />
      <main className="flex-1 pb-16 sm:pb-20">
        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6 sm:pt-10">
          <header className="fade-up border-b border-line pb-6">
            <h1 className="text-[28px] font-bold leading-tight sm:text-[34px]">Tentang mahasiswa.app</h1>
            <p className="mt-2.5 text-[16px] leading-relaxed text-muted sm:text-[17px]">
              Startup kecil dari Palangka Raya yang membantu mahasiswa memahami materi kuliahnya.
            </p>
          </header>
          <ArticleBody md={BODY} className="fade-up mt-7" />
          {/* Halus, disengaja tanpa nama lengkap */}
          <p className="mt-14 text-[13px] italic text-muted">Untuk U.K. — kamu tahu kamu.</p>
        </div>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">
          <Logo href={session ? "/dashboard" : "/"} className="text-base text-ink" />
          <nav aria-label="Tautan kaki" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/belajar" className="hover:text-ink">Panduan Belajar</Link>
            <Link href="/bantuan" className="hover:text-ink">Pusat Bantuan</Link>
            <Link href="/privasi" className="hover:text-ink">Kebijakan Privasi</Link>
            <Link href="/ketentuan" className="hover:text-ink">Ketentuan Layanan</Link>
          </nav>
          <p>© {new Date().getFullYear()} mahasiswa.app</p>
        </div>
      </footer>
    </div>
  );
}
