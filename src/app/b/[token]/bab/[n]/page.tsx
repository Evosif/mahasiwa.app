import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import { countView, loadShared } from "@/lib/share";
import { SignupCard } from "../../SignupCard";

type Props = { params: Promise<{ token: string; n: string }> };

async function load(params: Props["params"]) {
  const { token, n } = await params;
  const s = await loadShared(token);
  const index = Number(n) - 1;
  // Hanya bab yang dicentang pemilik di popup "Bagikan"
  if (!Number.isInteger(index) || !s.shared.includes(index)) notFound();
  return { token, s, index, chapter: s.chapters[index] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { s, chapter } = await load(params);
  return { title: `${chapter.title} · ${s.title}` };
}

const pager = "lift group flex min-w-0 flex-col rounded-2xl border-2 border-line bg-card px-4 py-3.5";

/** Satu bab yang dibagikan: hanya baca (tanpa editor, chat, dan progres). */
export default async function SharedChapterPage({ params }: Props) {
  const { token, s, index, chapter } = await load(params);
  await countView(s);
  const at = s.shared.indexOf(index);
  const prev = s.shared[at - 1];
  const next = s.shared[at + 1];

  return (
    <article>
      <Link
        href={`/b/${token}`}
        prefetch={false}
        className="mb-6 inline-flex max-w-full items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink pointer-coarse:min-h-[44px]"
      >
        <ArrowLeft className="size-4 shrink-0" />
        <span className="truncate">{s.title}</span>
      </Link>
      <p className="text-sm font-semibold text-primary">Bab {index + 1}</p>
      <h1 className="mt-1 text-[28px] font-bold leading-[1.2] [overflow-wrap:anywhere] sm:text-[36px]">{chapter.title}</h1>
      <div className="mt-6">
        {chapter.body.trim() ? <Markdown>{chapter.body}</Markdown> : <p className="text-muted">Bab ini belum berisi catatan.</p>}
      </div>

      {(prev !== undefined || next !== undefined) && (
        <nav aria-label="Pindah bab" className="mt-12 grid gap-3 border-t-2 border-line pt-6 sm:grid-cols-2">
          {prev !== undefined ? (
            <Link href={`/b/${token}/bab/${prev + 1}`} prefetch={false} className={pager}>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <ArrowLeft className="size-3.5" /> Bab sebelumnya
              </span>
              <span className="mt-1 truncate font-semibold group-hover:text-primary">{s.chapters[prev].title}</span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next !== undefined && (
            <Link href={`/b/${token}/bab/${next + 1}`} prefetch={false} className={`${pager} sm:items-end sm:text-right`}>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                Bab berikutnya <ArrowRight className="size-3.5" />
              </span>
              <span className="mt-1 max-w-full truncate font-semibold group-hover:text-primary">{s.chapters[next].title}</span>
            </Link>
          )}
        </nav>
      )}
      <SignupCard />
    </article>
  );
}
