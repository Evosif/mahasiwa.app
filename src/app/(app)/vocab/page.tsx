import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { Flashcard } from "@/models/Flashcard";
import { VocabManager } from "./VocabManager";

export const metadata = { title: "Vocabulary" };
export const dynamic = "force-dynamic";

export default async function VocabPage() {
  const user = await requireUser();
  const [cards, due] = await Promise.all([
    Flashcard.find({ userId: user._id, kind: "vocab" }).sort({ createdAt: -1 }).lean(),
    Flashcard.countDocuments({ userId: user._id, kind: "vocab", dueAt: { $lte: new Date() } }),
  ]);

  return (
    <>
      <PageHeader
        title="Kosakata Bahasa Inggris"
        description="Tulis kata atau frasa — arti, IPA, contoh kalimat, dan sinonim terisi otomatis. Semua kata masuk ke Review Harian."
        action={
          due > 0 ? (
            <Link
              href="/flashcard?only=vocab"
              className="btn-3d rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:brightness-105"
            >
              Review {due} kata
            </Link>
          ) : null
        }
      />
      <VocabManager
        items={cards.map((c) => ({
          id: String(c._id),
          word: c.vocab?.word ?? c.front ?? "",
          pos: c.vocab?.pos ?? "",
          ipa: c.vocab?.ipa ?? "",
          meaning: c.vocab?.meaning ?? c.back ?? "",
          definition: c.vocab?.definition ?? "",
          example: c.vocab?.example ?? "",
          exampleId: c.vocab?.exampleId ?? "",
          synonyms: c.vocab?.synonyms ?? [],
          level: c.vocab?.level ?? "",
          mastered: (c.interval ?? 0) >= 21,
        }))}
      />
    </>
  );
}
