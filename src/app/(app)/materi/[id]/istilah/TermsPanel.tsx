"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Lightbulb, Link2, Quote, Search, Sparkles, Target, TriangleAlert, X } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import { Highlight } from "@/components/Highlight";
import { BabIcon } from "@/components/NoteIcons";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";

export type Term = {
  term: string;
  definition: string;
  slug: string;
  chapter: { n: number; title: string } | null;
  /** Kalimat di catatan tempat istilah dipakai. */
  context: string | null;
  related: { term: string; slug: string }[];
};
type Insight = { simple: string; example: string; why: string; confusion: string };
type InsightState = Insight | "loading" | { error: string };

/** Untuk pencarian: huruf kecil tanpa tanda aksen. */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Satu bagian penjelasan: label kecil berikon + isi yang enak dibaca. */
function Part({ icon, label, children, tone = "text-muted" }: { icon: React.ReactNode; label: string; children: React.ReactNode; tone?: string }) {
  return (
    <div>
      <p className={cn("mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] [&_svg]:size-3.5", tone)}>
        {icon}
        {label}
      </p>
      {children}
    </div>
  );
}

const reading = "text-ink [--reading-size:15px] prose-p:my-0 prose-p:leading-relaxed";

/**
 * Halaman Istilah: fokus MEMAHAMI, bukan menghafal. Tiap istilah menampilkan artinya; "Pahami lebih dalam" membuka
 * kalimat asli di catatan (konteks), penjelasan sederhana, contoh nyata, kenapa penting, yang sering tertukar
 * (AI, disimpan), dan istilah terkait. Satu kolom selebar bacaan nyaman di semua layar.
 */
export function TermsPanel({ id, terms }: { id: string; terms: Term[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [insights, setInsights] = useState<Record<string, InsightState>>({});
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const shown = useMemo(() => {
    const q = fold(query.trim());
    return q ? terms.filter((t) => fold(`${t.term} ${t.definition}`).includes(q)) : terms;
  }, [terms, query]);

  // Kelompok per huruf awal (angka & simbol di "#")
  const groups = useMemo(() => {
    const out: { letter: string; items: Term[] }[] = [];
    for (const t of shown) {
      const first = fold(t.term).charAt(0).toUpperCase();
      const letter = /[A-Z]/.test(first) ? first : "#";
      const g = out.find((x) => x.letter === letter);
      if (g) g.items.push(t);
      else out.push({ letter, items: [t] });
    }
    return out;
  }, [shown]);

  async function load(t: Term) {
    setInsights((s) => ({ ...s, [t.slug]: "loading" }));
    try {
      const data = await api<Insight>(`/api/materials/${id}/terms`, { json: { term: t.term } });
      setInsights((s) => ({ ...s, [t.slug]: data }));
    } catch (err) {
      setInsights((s) => ({ ...s, [t.slug]: { error: err instanceof Error ? err.message : "Gagal memuat penjelasan" } }));
    }
  }

  function toggle(t: Term) {
    const opening = !open.has(t.slug);
    setOpen((s) => {
      const next = new Set(s);
      if (!next.delete(t.slug)) next.add(t.slug);
      return next;
    });
    if (opening && !insights[t.slug]) load(t);
  }

  /** Buka istilah terkait, gulir ke sana, dan sorot sebentar. */
  function jump(slug: string) {
    const t = terms.find((x) => x.slug === slug);
    if (!t) return;
    if (!shown.includes(t)) setQuery("");
    if (!open.has(slug)) toggle(t);
    setFlash(slug);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 1600);
    requestAnimationFrame(() => document.getElementById(`istilah-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <>
      <label className="relative mb-6 block">
        <span className="sr-only">Cari istilah</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari istilah atau artinya…"
          className="h-12 w-full rounded-2xl border-2 border-line bg-card pl-11 pr-12 text-[16px] text-ink outline-none transition-colors placeholder:text-muted focus:border-primary sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-ink pointer-coarse:size-11"
          >
            <X className="size-4" />
          </button>
        )}
      </label>

      {shown.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-line p-8 text-center text-sm text-muted">Tidak ada istilah yang cocok dengan “{query}”.</p>
      ) : (
        <div className="space-y-7">
          {groups.map((g) => (
            <section key={g.letter} aria-label={`Huruf ${g.letter}`}>
              <h2 className="mb-2.5 flex items-center gap-3 px-1 font-display text-sm font-bold text-primary">
                {g.letter}
                <span className="h-px flex-1 bg-line" aria-hidden />
              </h2>
              <div className="stagger space-y-3">
                {g.items.map((t) => {
                  const isOpen = open.has(t.slug);
                  const info = insights[t.slug];
                  const panel = `istilah-detail-${t.slug}`;
                  return (
                    <article
                      key={t.slug}
                      id={`istilah-${t.slug}`}
                      className={cn(
                        "scroll-mt-20 rounded-3xl border-2 bg-card transition-[border-color,box-shadow] duration-300",
                        flash === t.slug ? "border-primary shadow-[0_4px_0_var(--primary-ink)]" : "border-line",
                      )}
                    >
                      <div className="p-4 sm:p-5">
                        <h3 className="text-[17px] font-bold leading-snug [overflow-wrap:anywhere] sm:text-lg">
                          <Highlight text={t.term} query={query} />
                        </h3>
                        <p className="mt-1.5 text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">
                          <Highlight text={t.definition || "Belum ada definisi."} query={query} />
                        </p>

                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggle(t)}
                            aria-expanded={isOpen}
                            aria-controls={panel}
                            className={cn(
                              "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-[13px] font-bold transition-colors pointer-coarse:h-11",
                              isOpen ? "border-primary/50 bg-primary-soft text-primary" : "border-line text-ink hover:border-primary/50 hover:text-primary",
                            )}
                          >
                            <Lightbulb className="size-4" strokeWidth={1.9} />
                            Pahami lebih dalam
                            <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
                          </button>
                          {t.chapter && (
                            <Link
                              href={`/materi/${id}/bab/${t.chapter.n}`}
                              className="inline-flex h-9 min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:h-11"
                            >
                              <BabIcon className="size-4 shrink-0" strokeWidth={1.8} />
                              <span className="truncate">Bab {t.chapter.n}</span>
                            </Link>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div id={panel} className="fade-up space-y-4 border-t-2 border-line px-4 py-4 sm:px-5 sm:py-5">
                          {t.context && (
                            <Part icon={<Quote />} label="Dalam catatanmu">
                              <blockquote className="rounded-2xl border-l-4 border-primary/60 bg-raised/60 px-4 py-3 text-[14.5px] italic leading-relaxed text-ink [overflow-wrap:anywhere]">
                                <Highlight text={t.context} query={t.term.replace(/\s*\([^)]*\)\s*/g, " ").trim()} />
                                {t.chapter && (
                                  <Link href={`/materi/${id}/bab/${t.chapter.n}`} className="mt-1.5 block not-italic text-xs font-semibold text-muted hover:text-ink">
                                    Bab {t.chapter.n}: {t.chapter.title}
                                  </Link>
                                )}
                              </blockquote>
                            </Part>
                          )}

                          {info === "loading" || info === undefined ? (
                            <div className="space-y-2.5" aria-live="polite">
                              <p className="text-sm text-muted">Dosen AI sedang menyiapkan penjelasan…</p>
                              {[92, 78, 85].map((w, i) => (
                                <span key={i} className="block h-3.5 animate-pulse rounded-full bg-raised" style={{ width: `${w}%` }} />
                              ))}
                            </div>
                          ) : "error" in info ? (
                            <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                              {info.error}{" "}
                              <button type="button" onClick={() => load(t)} className="font-bold underline underline-offset-2">
                                Coba lagi
                              </button>
                            </p>
                          ) : (
                            <>
                              <Part icon={<Lightbulb />} label="Penjelasan sederhana" tone="text-primary">
                                <Markdown className={reading}>{info.simple}</Markdown>
                              </Part>
                              <Part icon={<Sparkles />} label="Contoh nyata" tone="text-success">
                                <Markdown className={reading}>{info.example}</Markdown>
                              </Part>
                              <Part icon={<Target />} label="Kenapa penting" tone="text-info">
                                <Markdown className={reading}>{info.why}</Markdown>
                              </Part>
                              {info.confusion && (
                                <Part icon={<TriangleAlert />} label="Jangan tertukar" tone="text-sun">
                                  <Markdown className={reading}>{info.confusion}</Markdown>
                                </Part>
                              )}
                            </>
                          )}

                          {t.related.length > 0 && (
                            <Part icon={<Link2 />} label="Istilah terkait">
                              <div className="flex flex-wrap gap-2">
                                {t.related.map((r) => (
                                  <button
                                    key={r.slug}
                                    type="button"
                                    onClick={() => jump(r.slug)}
                                    className="inline-flex h-9 max-w-full items-center rounded-full bg-raised px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-primary-soft hover:text-primary pointer-coarse:h-11"
                                  >
                                    <span className="truncate">{r.term}</span>
                                  </button>
                                ))}
                              </div>
                            </Part>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
