import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { plainText, sentenceAround, splitChapters } from "@/lib/chapters";
import { EmptyState } from "@/components/ui";
import { SectionHeader } from "../SectionHeader";
import { TermsPanel, type Term } from "./TermsPanel";

export const metadata = { title: "Istilah Penting" };

/** Kata kunci pencarian istilah di teks: tanpa keterangan dalam kurung, huruf kecil. */
const keyOf = (term: string) => term.replace(/\s*\([^)]*\)\s*/g, " ").trim().toLowerCase();
const slugOf = (term: string) => term.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "istilah";

export default async function MaterialTermsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:istilah");
  const chapters = splitChapters(m.summary ?? "").chapters.map((c) => ({ title: c.title, text: plainText(c.body) }));

  // Slug jadi id elemen & kunci daftar: istilah yang slugnya sama ("C" dan "C++") diberi akhiran supaya tidak bentrok
  const used = new Map<string, number>();
  const base = (m.keyTerms ?? [])
    .map((k) => ({ term: (k.term ?? "").trim(), definition: (k.definition ?? "").trim() }))
    .filter((k) => k.term)
    .map((k) => {
      const slug = slugOf(k.term);
      const n = (used.get(slug) ?? 0) + 1;
      used.set(slug, n);
      return { ...k, key: keyOf(k.term), slug: n > 1 ? `${slug}-${n}` : slug };
    });

  const terms: Term[] = base
    .map((k) => {
      const at = k.key.length >= 3 ? chapters.findIndex((c) => c.text.toLowerCase().includes(k.key)) : -1;
      const context = at >= 0 ? sentenceAround(chapters[at].text, k.key) : null;
      // Istilah lain yang disebut di definisi/konteks istilah ini → tautan "Istilah terkait"
      const around = `${k.definition} ${context ?? ""}`.toLowerCase();
      const related = base.filter((o) => o.slug !== k.slug && o.key.length >= 3 && around.includes(o.key)).slice(0, 4);
      return {
        term: k.term,
        definition: k.definition,
        slug: k.slug,
        chapter: at >= 0 ? { n: at + 1, title: chapters[at].title } : null,
        context,
        related: related.map((o) => ({ term: o.term, slug: o.slug })),
      };
    })
    .sort((a, b) => a.term.localeCompare(b.term, "id", { sensitivity: "base" }));

  return (
    <div className="mx-auto max-w-3xl">
      <SectionHeader
        id={id}
        material={m.title}
        title="Istilah Penting"
        description={terms.length ? `${terms.length} istilah kunci. Pahami arti, konteks, dan contohnya, bukan sekadar hafalan.` : undefined}
      />
      {terms.length === 0 ? (
        <EmptyState pose="think" title="Tidak ada istilah">AI tidak menemukan istilah khusus di materi ini.</EmptyState>
      ) : (
        <TermsPanel id={id} terms={terms} />
      )}
    </div>
  );
}
