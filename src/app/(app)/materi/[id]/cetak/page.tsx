import { loadMaterial } from "@/lib/material";
import { splitChapters } from "@/lib/chapters";
import { Markdown } from "@/components/Markdown";
import { BackToMaterial } from "../SectionHeader";
import { PrintButton } from "./PrintButton";

export const metadata = { title: "Ekspor PDF" };

/**
 * Semua bab + istilah dalam satu halaman, siap dicetak / disimpan sebagai PDF lewat dialog cetak browser.
 * `?bab=n`: hanya satu bab (tombol Ekspor PDF di halaman bab).
 */
export default async function MaterialPrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ bab?: string }> }) {
  const { id } = await params;
  const { bab } = await searchParams;
  const { m } = await loadMaterial(id);
  const split = splitChapters(m.summary);
  const only = bab ? Number(bab) - 1 : -1;
  const single = Number.isInteger(only) && !!split.chapters[only];
  const intro = single ? "" : split.intro;
  const chapters = single ? [split.chapters[only]] : split.chapters;
  const terms = single ? [] : (m.keyTerms ?? []).filter((k) => k.term);
  const date = new Date(m.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

  return (
    <div className="print-doc mx-auto max-w-[880px]">
      <BackToMaterial id={id} title={m.title} className="mb-4" />
      <div className="no-print mb-8 flex flex-col gap-3 rounded-3xl border-2 border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="font-bold">Pratinjau PDF</p>
          <p className="text-sm text-muted">Tekan Simpan PDF, lalu pilih &ldquo;Simpan sebagai PDF&rdquo; di jendela cetak.</p>
        </div>
        <PrintButton />
      </div>

      <p className="text-sm text-muted">
        {single ? m.title : [m.subject, date, `${chapters.length} bab`].filter(Boolean).join(" · ")}
      </p>
      <h1 className="mt-1 text-[26px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[30px]">{single ? chapters[0].title : m.title}</h1>
      {intro && <div className="mt-4"><Markdown>{intro}</Markdown></div>}

      {single ? (
        <div className="mt-6"><Markdown>{chapters[0].body}</Markdown></div>
      ) : (
        chapters.map((c, i) => (
          <section key={i} className="mt-10">
            <h2 className="mb-3 border-b-2 border-line pb-2 text-xl font-bold">
              Bab {i + 1}. {c.title}
            </h2>
            <Markdown>{c.body}</Markdown>
          </section>
        ))
      )}

      {terms.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 border-b-2 border-line pb-2 text-xl font-bold">Istilah Penting</h2>
          <dl className="space-y-2.5">
            {terms.map((k) => (
              <div key={k.term}>
                <dt className="font-semibold">{k.term}</dt>
                <dd className="text-muted">{k.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <p className="mt-12 text-xs text-muted">Dibuat dengan mahasiswa.app</p>
    </div>
  );
}
