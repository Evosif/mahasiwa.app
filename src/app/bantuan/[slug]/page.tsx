import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { articlesIn, helpArticle, helpCategory, relatedArticles } from "@/lib/help";
import { GUIDES } from "@/lib/guides";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArticleBody } from "../ArticleBody";
import { ArticleList, ArticleRow } from "../ui";
import { ContactCard } from "../ContactCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = helpArticle((await params).slug);
  return a ? { title: a.title, description: a.desc, alternates: { canonical: `/bantuan/${a.slug}` } } : {};
}

export default async function HelpArticlePage({ params }: Props) {
  const a = helpArticle((await params).slug);
  if (!a) notFound();
  const cat = helpCategory(a.category)!;
  const siblings = articlesIn(cat.id);
  // Tautan silang: panduan /belajar yang membahas artikel ini
  const guides = GUIDES.filter((g) => g.help.includes(a.slug));
  // Jalur remah roti (breadcrumb) untuk mesin pencari — sama dengan navigasi visual di atas
  // (Pusat Bantuan → artikel; kategori hanya jangkar, bukan URL sendiri).
  const nonce = (await headers()).get("x-nonce"); // skrip inline JSON-LD butuh nonce CSP (src/proxy.ts)
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Pusat Bantuan", item: `${siteUrl()}/bantuan` },
      { "@type": "ListItem", position: 2, name: a.title, item: `${siteUrl()}/bantuan/${a.slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" nonce={nonce ?? undefined} dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 sm:pt-8">
        <nav aria-label="Lokasi" className="fade-up flex flex-wrap items-center gap-1 text-sm text-muted">
          <Link href="/bantuan" className="rounded-md py-1 hover:text-ink">
            Pusat Bantuan
          </Link>
          <ChevronRight className="size-4 shrink-0" aria-hidden />
          <Link href={`/bantuan#${cat.id}`} className="rounded-md py-1 hover:text-ink">
            {cat.title}
          </Link>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
          <article className="min-w-0">
            <header className="fade-up border-b border-line pb-6">
              <h1 className="text-[28px] font-bold leading-tight sm:text-[34px]">{a.title}</h1>
              <p className="mt-2.5 text-[16px] leading-relaxed text-muted sm:text-[17px]">{a.desc}</p>
            </header>

            <ArticleBody md={a.body} className="fade-up mt-7" />

            <section aria-labelledby="baca-juga" className="mt-14">
              <h2 id="baca-juga" className="mb-1 text-lg font-bold">
                Baca juga
              </h2>
              <ArticleList>
                {relatedArticles(a).map((r) => (
                  <ArticleRow key={r.slug} slug={r.slug} title={r.title} desc={r.desc} />
                ))}
              </ArticleList>
            </section>

            {guides.length > 0 && (
              <section aria-labelledby="panduan-terkait" className="mt-10">
                <h2 id="panduan-terkait" className="mb-1 text-lg font-bold">
                  Panduan belajar terkait
                </h2>
                <ArticleList>
                  {guides.map((g) => (
                    <ArticleRow key={g.slug} slug={g.slug} href={`/belajar/${g.slug}`} title={g.title} desc={g.desc} />
                  ))}
                </ArticleList>
              </section>
            )}
          </article>

          {/* Artikel sekategori (desktop); di HP diganti "Baca juga" */}
          <aside className="hidden lg:block">
            <div className="sticky top-28">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{cat.title}</p>
              <ul className="border-l border-line">
                {siblings.map((s) => {
                  const on = s.slug === a.slug;
                  return (
                    <li key={s.slug}>
                      <Link
                        href={`/bantuan/${s.slug}`}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "-ml-px block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors",
                          on ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink",
                        )}
                      >
                        {s.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <Link href="/bantuan" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
                <ArrowLeft className="size-4" /> Semua artikel
              </Link>
            </div>
          </aside>
        </div>
      </div>
      <ContactCard />
    </>
  );
}
