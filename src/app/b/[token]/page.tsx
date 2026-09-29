import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { BabIcon, FlashcardsIcon } from "@/components/NoteIcons";
import { briefText } from "@/lib/chapters";
import { countView, loadShared } from "@/lib/share";
import { STUDY_CARDS } from "@/lib/flashcards";
import { Flashcard } from "@/models/Flashcard";
import { SignupCard } from "./SignupCard";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await loadShared((await params).token);
  return { title: s.title };
}

const row = "lift group flex min-h-[64px] items-center gap-3 rounded-3xl border-2 border-line bg-card px-3 py-3 sm:gap-4 sm:px-4 sm:py-3.5";

/** Halaman depan tautan "Bagikan": judul materi, bab yang dibagikan, dan flashcard (bila diizinkan pemilik). */
export default async function SharedMaterialPage({ params }: Props) {
  const { token } = await params;
  const s = await loadShared(token);
  await countView(s);
  const cards = s.flashcards ? await Flashcard.countDocuments({ materialId: s.id, userId: s.ownerId, ...STUDY_CARDS }) : 0;
  const lead = briefText(s.intro) || briefText(s.chapters[s.shared[0]]?.body ?? "");
  const date = s.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  const empty = s.shared.length === 0 && !s.flashcards;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {s.subject && <span className="max-w-full truncate rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{s.subject}</span>}
        <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-muted">{s.shared.length} bab</span>
        <span className="text-xs text-muted">{date}</span>
      </div>
      <h1 className="text-[24px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[32px]">{s.title}</h1>
      {s.owner && <p className="mt-1.5 text-sm text-muted">Dibagikan oleh <b className="font-semibold text-ink">{s.owner}</b></p>}
      {lead && !empty && <p className="mt-4 leading-relaxed text-muted">{lead}</p>}

      {empty ? (
        <p className="mt-8 rounded-3xl border-2 border-dashed border-line p-8 text-center text-sm text-muted">
          Pemilik catatan ini sedang tidak membagikan isinya.
        </p>
      ) : (
        <>
          {s.flashcards && (
            <Link href={`/b/${token}/flashcard`} prefetch={false} className={`${row} mt-6`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                <FlashcardsIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold group-hover:text-primary">Flashcards</span>
                <span className="text-sm text-muted">{cards} kartu untuk latihan mengingat</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
            </Link>
          )}

          {s.shared.length > 0 && (
            <section className="mt-8" aria-labelledby="bab-title">
              <h2 id="bab-title" className="mb-4 flex items-center gap-2 text-xl font-bold">
                <BabIcon className="size-[22px] text-primary" /> Bab
              </h2>
              <ol className="stagger space-y-3">
                {s.shared.map((i) => (
                  <li key={i}>
                    <Link href={`/b/${token}/bab/${i + 1}`} prefetch={false} className={row}>
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-raised text-sm font-bold text-muted sm:size-10">{i + 1}</span>
                      <span className="min-w-0 flex-1 font-semibold leading-snug [overflow-wrap:anywhere] group-hover:text-primary">{s.chapters[i].title}</span>
                      <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}

      <SignupCard />
    </>
  );
}
