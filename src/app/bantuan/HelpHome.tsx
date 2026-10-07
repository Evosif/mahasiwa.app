"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { HelpIndexItem } from "@/lib/help";
import { Mascot } from "@/components/Mascot";
import { LineInput } from "@/components/LineInput";
import { escapeRegex, fold } from "@/lib/utils";
import { ArticleList, ArticleRow } from "./ui";

type Props = {
  index: HelpIndexItem[];
  categories: Record<string, string>;
  initialQuery: string;
  children: React.ReactNode;
};

/** Potongan kalimat di sekitar kata yang cocok (untuk hasil yang cocoknya hanya di isi artikel). */
function snippet(text: string, terms: string[]) {
  const lower = text.toLowerCase();
  const at = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (at === undefined) return null;
  const start = Math.max(0, lower.lastIndexOf(" ", Math.max(0, at - 60)) + 1);
  const end = Math.min(text.length, text.indexOf(" ", at + 110) === -1 ? text.length : text.indexOf(" ", at + 110));
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

function Marked({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.map(escapeRegex).join("|")})`, "ig"));
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-primary-soft px-0.5 font-semibold text-primary">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

/**
 * Beranda Pusat Bantuan: judul + kolom cari. Selama ada kata kunci, daftar kategori (children, dirender server)
 * disembunyikan dan diganti hasil pencarian judul, ringkasan, kata kunci, dan isi artikel.
 */
export function HelpHome({ index, categories, initialQuery, children }: Props) {
  const [q, setQ] = useState(initialQuery);
  const input = useRef<HTMLTextAreaElement>(null);
  const query = q.trim();

  // Kata kunci ikut tersimpan di alamat (?q=) supaya bisa dibagikan & kembali ke hasil yang sama
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
  }, [query]);

  // Tautan kategori (kepala halaman) saat hasil cari tampil: kosongkan pencarian dulu supaya bagiannya terlihat
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a")?.getAttribute("href") ?? "";
      const id = href.match(/^(?:\/bantuan)?#([\w-]+)$/)?.[1];
      const target = id && document.getElementById(id);
      if (!target || !target.closest("[hidden]")) return;
      setQ("");
      requestAnimationFrame(() => target.scrollIntoView());
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const terms = useMemo(() => [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))], [query]);
  const results = useMemo(() => {
    if (!terms.length) return [];
    const folded = terms.map(fold);
    return index
      .map((a) => {
        const title = fold(a.title);
        const desc = fold(a.desc);
        const text = fold(a.text);
        let score = 0;
        for (const t of folded) {
          if (title.includes(t)) score += 6;
          else if (desc.includes(t)) score += 3;
          else if (text.includes(t)) score += 1;
          else return null;
        }
        const inHead = folded.every((t) => title.includes(t) || desc.includes(t));
        return { a, score, extra: inHead ? null : snippet(a.text, terms) };
      })
      .filter((r) => r !== null)
      .sort((x, y) => y.score - x.score);
  }, [index, terms]);

  return (
    <>
      <section className="mx-auto max-w-3xl px-4 pb-12 pt-10 text-center sm:pb-16 sm:pt-20">
        <h1 className="fade-up text-[34px] font-bold leading-[1.12] sm:text-[44px] lg:text-[52px]">Ada yang bisa kami bantu?</h1>
        <p className="fade-up mx-auto mt-4 max-w-xl leading-relaxed text-muted sm:text-[17px]" style={{ animationDelay: "70ms" }}>
          Panduan dan jawaban seputar mahasiswa.app, dari materi pertamamu sampai flashcard, kuis, dan persiapan ujian.
        </p>

        <form role="search" onSubmit={(e) => e.preventDefault()} className="fade-up relative mx-auto mt-8 max-w-xl" style={{ animationDelay: "140ms" }}>
          <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <LineInput
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQ("")}
            enterKeyHint="search"
            placeholder="Cari artikel… (mis. flashcard, YouTube, kata sandi)"
            aria-label="Cari artikel bantuan"
            className="h-14 leading-14 w-full rounded-full border-2 border-line bg-card pl-13 pr-12 text-[16px] text-ink shadow-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/15"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                input.current?.focus();
              }}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <X className="size-4" />
            </button>
          )}
        </form>
      </section>

      {query && (
        <section aria-live="polite" className="mx-auto max-w-3xl px-4 sm:px-6">
          {results.length ? (
            <>
              <p className="mb-2 text-sm text-muted">
                {results.length} artikel untuk <b className="text-ink">&ldquo;{query}&rdquo;</b>
              </p>
              <ArticleList stagger>
                {results.map(({ a, extra }) => (
                  <ArticleRow
                    key={a.slug}
                    slug={a.slug}
                    label={categories[a.category]}
                    title={<Marked text={a.title} terms={terms} />}
                    desc={<Marked text={extra ?? a.desc} terms={terms} />}
                  />
                ))}
              </ArticleList>
            </>
          ) : (
            <div className="fade-up flex flex-col items-center py-6 text-center">
              <Mascot pose="search" />
              <p className="mt-3 text-lg font-semibold">Belum ada artikel untuk &ldquo;{query}&rdquo;</p>
              <p className="mt-1 max-w-sm text-sm text-muted">
                Coba kata lain, misalnya <b className="text-ink">kuis</b>, <b className="text-ink">streak</b>, atau <b className="text-ink">PDF</b>. Masih buntu?{" "}
                <a href="#kontak" className="font-semibold text-primary hover:underline">
                  Hubungi kami
                </a>
                .
              </p>
            </div>
          )}
        </section>
      )}

      <div hidden={!!query}>{children}</div>
    </>
  );
}
