import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { splitChapters } from "@/lib/chapters";
import { loadDeck } from "@/lib/flashcards";
import { SectionHeader } from "../SectionHeader";
import { FlashcardPanel } from "./FlashcardPanel";

export const metadata = { title: "Flashcards" };

export default async function MaterialFlashcardsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:flashcard");
  const deck = await loadDeck(id, user._id);

  return (
    <div className="mx-auto max-w-4xl">
      <SectionHeader
        id={id}
        material={m.title}
        title="Flashcards"
        description="Kartu konsep & istilah kunci yang diulang otomatis tepat sebelum lupa."
      />
      <FlashcardPanel id={id} chapters={splitChapters(m.summary ?? "").chapters.map((c) => c.title)} deck={deck} />
    </div>
  );
}
