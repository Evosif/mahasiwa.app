import Link from "next/link";
import { BookA, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { track } from "@/lib/track";
import { plainText, sentenceAround, splitChapters } from "@/lib/chapters";
import { escapeRegex } from "@/lib/utils";
import { EmptyState, PageHeader } from "@/components/ui";
import { LineInput } from "@/components/LineInput";
import { Highlight } from "@/components/Highlight";
import { BabIcon } from "@/components/NoteIcons";
import { Material } from "@/models/Material";

export const metadata = { title: "Cari di Catatan" };

type Hit = { href: string; label: string; snippet: string; term?: boolean };

/**
 * Cari satu konsep di isi SEMUA catatan (bukan hanya judul): hasil per materi → bab tempat kata itu dibahas
 * (dengan kalimatnya) dan istilah yang cocok. Pintu masuk: kolom "Cari materi…" di Dashboard (Enter / tautan).
 */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  track(user._id, "buka:cari");
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const key = q.toLowerCase();

  let groups: { id: string; title: string; subject: string; hits: Hit[] }[] = [];
  if (q.length >= 2) {
    const re = { $regex: escapeRegex(q), $options: "i" };
    const materials = await Material.find({ userId: user._id, status: "ready", $or: [{ summary: re }, { title: re }, { "keyTerms.term": re }] })
      .sort({ createdAt: -1 })
      .limit(40)
      .select("title subject summary keyTerms")
      .lean();
    groups = materials
      .map((m) => {
        const id = String(m._id);
        const hits: Hit[] = [];
        splitChapters(m.summary ?? "").chapters.forEach((c, i) => {
          const text = plainText(c.body);
          const inTitle = c.title.toLowerCase().includes(key);
          const snippet = sentenceAround(text, key, 1) ?? (inTitle ? text.slice(0, 180) + (text.length > 180 ? "…" : "") : null);
          if (snippet) hits.push({ href: `/materi/${id}/bab/${i + 1}`, label: `Bab ${i + 1}: ${c.title}`, snippet });
        });
        for (const t of m.keyTerms ?? []) {
          if (t.term && (t.term.toLowerCase().includes(key) || (t.definition ?? "").toLowerCase().includes(key)))
            hits.push({ href: `/materi/${id}/istilah`, label: t.term, snippet: t.definition ?? "", term: true });
        }
        return { id, title: m.title, subject: m.subject ?? "", hits: hits.slice(0, 8) };
      })
      .filter((g) => g.hits.length);
  }
  const total = groups.reduce((a, g) => a + g.hits.length, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Cari di Catatan" description="Temukan di bab mana sebuah konsep dibahas, di semua materimu." />
      <form action="/cari" className="relative mb-6">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <LineInput
          name="q"
          aria-label="Cari di catatan"
          defaultValue={q}
          autoFocus={!q}
          enterKeyHint="search"
          submitOnEnter
          placeholder="Mis. elastisitas, Orde Baru, hukum Ohm…"
          className="h-12 leading-12 w-full rounded-2xl border-2 border-line bg-card pl-11 pr-4 text-[16px] text-ink outline-none transition-colors placeholder:text-muted focus:border-primary sm:text-sm"
        />
      </form>

      {q.length < 2 ? (
        <p className="text-sm text-muted">Ketik minimal 2 huruf lalu tekan Enter.</p>
      ) : groups.length === 0 ? (
        <EmptyState pose="search" title="Tidak ditemukan">
          Tidak ada catatan yang membahas “{q}”. Coba kata lain atau istilah yang lebih umum.
        </EmptyState>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {total} hasil di {groups.length} materi
          </p>
          <div className="stagger space-y-4">
            {groups.map((g) => (
              <section key={g.id} className="rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Link href={`/materi/${g.id}`} className="min-w-0 text-[17px] font-bold leading-snug [overflow-wrap:anywhere] hover:text-primary">
                    {g.title}
                  </Link>
                  {g.subject && <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{g.subject}</span>}
                </div>
                <ul className="space-y-2">
                  {g.hits.map((h, i) => (
                    <li key={i}>
                      <Link href={h.href} className="group block rounded-2xl bg-raised/50 px-4 py-3 transition-colors hover:bg-raised">
                        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted group-hover:text-primary">
                          {h.term ? <BookA className="size-3.5 shrink-0" /> : <BabIcon className="size-3.5 shrink-0" strokeWidth={1.8} />}
                          <span className="truncate">{h.term ? `Istilah: ${h.label}` : h.label}</span>
                        </span>
                        <span className="mt-1 block text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">
                          <Highlight text={h.snippet} query={q} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
