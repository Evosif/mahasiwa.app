import type { Metadata } from "next";
import { HELP_CATEGORIES, articlesIn, helpIndex } from "@/lib/help";
import { ScrollReveal } from "@/components/ScrollReveal";
import { ArticleList, ArticleRow } from "./ui";
import { ContactCard } from "./ContactCard";
import { HelpHome } from "./HelpHome";

export const metadata: Metadata = {
  title: "Pusat Bantuan",
  description: "Panduan dan jawaban seputar mahasiswa.app: membuat catatan dari materi kuliah, flashcard, kuis, prediksi soal ujian, akun, dan privasi.",
  alternates: { canonical: "/bantuan" },
};

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const titles = Object.fromEntries(HELP_CATEGORIES.map((c) => [c.id, c.title]));

  return (
    <>
      <ScrollReveal />
      <HelpHome index={helpIndex()} categories={titles} initialQuery={typeof q === "string" ? q.slice(0, 100) : ""}>
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          {/* Tiap kategori: judul di kiri, daftar artikel polos di kanan (HP: bertumpuk) */}
          {HELP_CATEGORIES.map((c) => (
            <section key={c.id} id={c.id} aria-labelledby={`judul-${c.id}`} className="scroll-mt-28 border-t border-line py-10 first:border-t-0 sm:py-12">
              <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
                <div data-reveal>
                  {/* top-28: kapsul header berakhir di 90px dari tepi atas */}
                  <div className="lg:sticky lg:top-28">
                    <h2 id={`judul-${c.id}`} className="text-[22px] font-bold sm:text-2xl">
                      {c.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.desc}</p>
                  </div>
                </div>
                <ArticleList stagger>
                  {articlesIn(c.id).map((a) => (
                    <ArticleRow key={a.slug} slug={a.slug} title={a.title} desc={a.desc} />
                  ))}
                </ArticleList>
              </div>
            </section>
          ))}
        </div>
      </HelpHome>
      <ContactCard />
    </>
  );
}
