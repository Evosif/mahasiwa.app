import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { GUIDES, guideBySlug, type Guide } from "@/lib/guides";
import { helpArticle } from "@/lib/help";
import { siteUrl } from "@/lib/site";
import { ArticleBody } from "@/app/bantuan/ArticleBody";
import { ArticleList, ArticleRow } from "@/app/bantuan/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  return g
    ? {
        title: g.title,
        description: g.desc,
        alternates: { canonical: `/belajar/${g.slug}` },
        openGraph: { type: "article", modifiedTime: g.updated },
      }
    : {};
}

/** "2026-10-10" → "10 Oktober 2026" (UTC agar tidak mundur sehari di zona waktu barat). */
const longDate = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Kartu ajakan di akhir artikel: satu tindakan ke /register (teks tombol sama dengan landing). */
function CtaCard() {
  return (
    <div className="mt-12 rounded-3xl border-2 border-line bg-card p-6 text-center sm:p-8">
      <h2 className="text-lg font-bold sm:text-xl">Praktikkan lewat materimu sendiri</h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-muted">
        Upload satu materi kuliah di mahasiswa.app dan langsung dapat catatan per bab, kuis, flashcard, dan prediksi soal ujian.
      </p>
      <Link
        href="/register"
        className="btn-3d mt-5 inline-flex items-center justify-center rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-on-primary transition hover:brightness-105"
      >
        Mulai Belajar — Gratis
      </Link>
    </div>
  );
}

export default async function GuidePage({ params }: Props) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const nonce = (await headers()).get("x-nonce"); // skrip inline JSON-LD butuh nonce CSP (src/proxy.ts)

  // Panduan lain (semua kecuali yang sedang dibaca)
  const others = GUIDES.filter((x: Guide) => x.slug !== g.slug);
  // Artikel Pusat Bantuan terkait (tautan silang: memberi jalur crawl dari panduan ke bantuan)
  const help = g.help.map(helpArticle).filter((a): a is NonNullable<typeof a> => !!a);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: g.title,
        description: g.desc,
        inLanguage: "id",
        datePublished: g.updated,
        dateModified: g.updated,
        mainEntityOfPage: `${siteUrl()}/belajar/${g.slug}`,
        author: { "@type": "Organization", name: "Mahasiswa.app", url: siteUrl() },
        publisher: { "@type": "Organization", name: "Mahasiswa.app", url: siteUrl() },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Panduan Belajar", item: `${siteUrl()}/belajar` },
          { "@type": "ListItem", position: 2, name: g.title, item: `${siteUrl()}/belajar/${g.slug}` },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6 sm:pt-10">
      <script type="application/ld+json" nonce={nonce ?? undefined} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav aria-label="Lokasi" className="fade-up flex items-center gap-1 text-sm text-muted">
        <Link href="/belajar" className="rounded-md py-1 hover:text-ink">
          Panduan Belajar
        </Link>
        <ChevronRight className="size-4 shrink-0" aria-hidden />
        <span className="py-1">{g.nav}</span>
      </nav>

      <article className="min-w-0">
        <header className="fade-up border-b border-line pb-6">
          <h1 className="text-[28px] font-bold leading-tight sm:text-[34px]">{g.title}</h1>
          <p className="mt-2.5 text-[16px] leading-relaxed text-muted sm:text-[17px]">{g.desc}</p>
          <p className="mt-3 text-[13px] text-muted">Diperbarui {longDate(g.updated)}</p>
        </header>

        <ArticleBody md={g.body} className="fade-up mt-7" />

        {/* FAQ: bentuk yang sama dengan FAQ landing page, satu pertanyaan satu baris terbuka-tutup */}
        <section aria-labelledby="faq-panduan" className="mt-12">
          <h2 id="faq-panduan" className="mb-4 text-lg font-bold sm:text-xl">
            Pertanyaan umum
          </h2>
          <div className="space-y-3">
            {g.faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl border-2 border-line bg-paper px-5 py-4 open:border-primary/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <CtaCard />

        <section aria-labelledby="panduan-lain" className="mt-12">
          <h2 id="panduan-lain" className="mb-1 text-lg font-bold sm:text-xl">
            Panduan lain
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/belajar/${o.slug}`} className="group flex items-start gap-4 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug transition-colors group-hover:text-primary">{o.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{o.desc}</span>
                  </span>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-muted transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Tautan silang ke Pusat Bantuan: cara teknis memakai aplikasi dari teknik yang dibahas panduan */}
        {help.length > 0 && (
          <section aria-labelledby="bantuan-lain" className="mt-12">
            <h2 id="bantuan-lain" className="mb-1 text-lg font-bold sm:text-xl">
              Baca juga di Pusat Bantuan
            </h2>
            <ArticleList>
              {help.map((a) => (
                <ArticleRow key={a.slug} slug={a.slug} title={a.title} desc={a.desc} />
              ))}
            </ArticleList>
          </section>
        )}
      </article>
    </div>
  );
}
