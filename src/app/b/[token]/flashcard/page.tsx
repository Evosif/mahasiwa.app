import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { countView, loadShared } from "@/lib/share";
import { STUDY_CARDS } from "@/lib/flashcards";
import { Flashcard } from "@/models/Flashcard";
import { SignupCard } from "../SignupCard";
import { SharedDeck } from "./SharedDeck";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await loadShared((await params).token);
  return { title: `Flashcards · ${s.title}` };
}

/** Flashcard materi yang dibagikan: telusuri & balik kartu (tanpa jadwal SM-2 karena pembaca tidak masuk). */
export default async function SharedFlashcardsPage({ params }: Props) {
  const { token } = await params;
  const s = await loadShared(token);
  if (!s.flashcards) notFound();
  await countView(s);
  const cards = await Flashcard.find({ materialId: s.id, userId: s.ownerId, ...STUDY_CARDS })
    .sort({ createdAt: 1 })
    .select("front back")
    .limit(500)
    .lean();

  return (
    <div className="mx-auto max-w-[600px]">
      <Link
        href={`/b/${token}`}
        prefetch={false}
        className="mb-6 inline-flex max-w-full items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink pointer-coarse:min-h-[44px]"
      >
        <ArrowLeft className="size-4 shrink-0" />
        <span className="truncate">{s.title}</span>
      </Link>
      <h1 className="mb-6 text-[26px] font-bold leading-tight sm:text-[30px]">Flashcards</h1>
      {cards.length ? (
        <SharedDeck cards={cards.map((c) => ({ id: String(c._id), front: c.front ?? "", back: c.back ?? "" }))} />
      ) : (
        <p className="rounded-3xl border-2 border-dashed border-line p-8 text-center text-sm text-muted">Belum ada kartu.</p>
      )}
      <SignupCard />
    </div>
  );
}
