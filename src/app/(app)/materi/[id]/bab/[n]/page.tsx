import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { isReadable, splitChapters } from "@/lib/chapters";
import { ExportIcon, KuisIcon } from "@/components/NoteIcons";
import { BackToMaterial } from "../../SectionHeader";
import { ChapterEditor } from "./ChapterEditor";
import { ChapterChat } from "./ChapterChat";
import { ReadTracker } from "./ReadTracker";
import { ExplainBack } from "./ExplainBack";
import { ChapterReport } from "./ChapterReport";
import { ChatThread } from "@/models/ChatThread";

export const metadata = { title: "Bab" };

const pager = "lift group flex min-w-0 flex-col rounded-2xl border-2 border-line bg-card px-4 py-3.5";

/** Sidik jari singkat isi bab (kunci remount editor). */
function bodyKey(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Satu bab sebagai catatan: judul besar, editor dengan toolbar, panel Tanya AI di kanan (seperti pelajarin.ai). */
export default async function ChapterPage({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:bab");
  const { chapters } = splitChapters(m.summary);
  const index = Number(n) - 1;
  if (!Number.isInteger(index) || !chapters[index]) notFound();
  const chapter = chapters[index];
  const threads = await ChatThread.find({ materialId: id, userId: user._id, kind: "tutor" }).sort({ updatedAt: -1 }).select("title").limit(20).lean();
  const prev = index > 0 ? { href: `/materi/${id}/bab/${index}`, title: chapters[index - 1].title } : null;
  const next = index < chapters.length - 1 ? { href: `/materi/${id}/bab/${index + 2}`, title: chapters[index + 1].title } : null;

  return (
    <div className="chapter-page mx-auto pb-8">
      <div className="mb-7 flex items-center justify-between gap-4 sm:mb-8">
        <BackToMaterial id={id} title={m.title} className="min-w-0" />
        <Link
          href={`/materi/${id}/cetak?bab=${index + 1}`}
          aria-label="Ekspor PDF"
          className="no-print inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised pointer-coarse:h-[44px]"
        >
          <ExportIcon className="size-[18px]" />
          <span className="hidden sm:inline">Ekspor PDF</span>
        </Link>
      </div>

      <h1 className="text-[28px] font-bold leading-[1.2] [overflow-wrap:anywhere] sm:text-[36px]">{chapter.title}</h1>
      {/* Kunci ikut isi bab: setelah bab diperbaiki AI ("Laporkan kesalahan"), editor dimuat ulang dengan isi baru */}
      <ChapterEditor key={`${id}-${index}-${bodyKey(chapter.body)}`} id={id} index={index} title={chapter.title} body={chapter.body} />
      <ChapterReport id={id} index={index} />
      <ChapterChat key={`chat-${id}-${index}`} id={id} index={index} threads={threads.map((t) => ({ id: String(t._id), title: t.title ?? "" }))} />
      <ReadTracker
        id={id}
        index={index}
        title={chapter.title}
        done={(m.readChapters ?? []).includes(index) || !isReadable(chapter)}
        prevHref={prev?.href ?? null}
        nextHref={next?.href ?? null}
      />
      <ExplainBack key={`explain-${id}-${index}`} id={id} index={index} title={chapter.title} />

      <nav aria-label="Pindah bab" className="no-print mt-12 grid gap-3 border-t-2 border-line pt-6 sm:grid-cols-2">
        {prev ? (
          <Link href={prev.href} className={pager}>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <ArrowLeft className="size-3.5" /> Bab sebelumnya
            </span>
            <span className="mt-1 truncate font-semibold group-hover:text-primary">{prev.title}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <Link href={next.href} className={`${pager} sm:items-end sm:text-right`}>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              Bab berikutnya <ArrowRight className="size-3.5" />
            </span>
            <span className="mt-1 max-w-full truncate font-semibold group-hover:text-primary">{next.title}</span>
          </Link>
        ) : (
          <Link href={`/materi/${id}/kuis`} className={`${pager} sm:items-end sm:text-right`}>
            <span className="text-xs text-muted">Sudah sampai bab terakhir</span>
            <span className="mt-1 flex items-center gap-1.5 font-semibold text-primary">
              <KuisIcon className="size-[18px]" /> Uji pemahamanmu dengan kuis
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
