import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { STUDY_CARDS } from "@/lib/flashcards";
import { EmptyState, PageHeader } from "@/components/ui";
import { FlashcardReview } from "@/components/FlashcardReview";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";

export const metadata = { title: "Review Harian" };
export const dynamic = "force-dynamic";

export default async function FlashcardPage() {
  const user = await requireUser();
  const mine = { userId: user._id, ...STUDY_CARDS };
  const [due, total] = await Promise.all([
    Flashcard.find({ ...mine, dueAt: { $lte: new Date() } }).sort({ dueAt: 1 }).limit(100).lean(),
    Flashcard.countDocuments(mine),
  ]);
  const ids = [...new Set(due.filter((c) => c.materialId).map((c) => String(c.materialId)))];
  const materials = await Material.find({ _id: { $in: ids } }).select("title").lean();
  const title = new Map(materials.map((m) => [String(m._id), m.title]));

  return (
    <>
      <PageHeader
        title="Review Harian"
        description={`${due.length} kartu siap direview dari ${total} kartu. Sedikit tapi rutin mengalahkan belajar semalam suntuk.`}
      />
      {due.length === 0 ? (
        <EmptyState pose={total ? "cards-cheer" : "cards"} title={total ? "Semua kartu sudah direview" : "Belum ada kartu"}>
          {total ? (
            "Kembali lagi besok untuk review berikutnya."
          ) : (
            <>
              Buat flashcard dari <Link href="/materi" className="font-semibold text-primary">materi</Link>.
            </>
          )}
        </EmptyState>
      ) : (
        <div className="mx-auto max-w-xl">
          <FlashcardReview
            cards={due.map((c) => ({
              id: String(c._id),
              front: c.front ?? "",
              back: c.back ?? "",
              source: title.get(String(c.materialId)),
              srs: { ease: c.ease ?? 2.5, interval: c.interval ?? 0, repetitions: c.repetitions ?? 0 },
            }))}
          />
        </div>
      )}
    </>
  );
}
