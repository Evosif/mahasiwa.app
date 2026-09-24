import Link from "next/link";
import { Layers } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/ui";
import { FlashcardReview } from "@/components/FlashcardReview";
import { Flashcard } from "@/models/Flashcard";
import { Material } from "@/models/Material";

export const metadata = { title: "Review Harian" };
export const dynamic = "force-dynamic";

export default async function FlashcardPage({ searchParams }: { searchParams: Promise<{ only?: string }> }) {
  const user = await requireUser();
  const { only } = await searchParams;
  const filter: Record<string, unknown> = { userId: user._id, dueAt: { $lte: new Date() } };
  if (only === "vocab") filter.kind = "vocab";
  const [due, total] = await Promise.all([
    Flashcard.find(filter).sort({ dueAt: 1 }).limit(100).lean(),
    Flashcard.countDocuments({ userId: user._id }),
  ]);
  const ids = [...new Set(due.filter((c) => c.materialId).map((c) => String(c.materialId)))];
  const materials = await Material.find({ _id: { $in: ids } }).select("title").lean();
  const title = new Map(materials.map((m) => [String(m._id), m.title]));

  return (
    <>
      <PageHeader
        title="Review Harian"
        description={`${due.length} kartu siap direview dari ${total} kartu. Sedikit tapi rutin mengalahkan belajar semalam suntuk.`}
        action={
          <div className="flex gap-1 rounded-2xl border border-line bg-card p-1 text-sm">
            <Link href="/flashcard" className={`rounded-md px-3 py-1.5 ${only !== "vocab" ? "bg-primary-soft font-semibold text-primary" : "text-muted"}`}>
              Semua
            </Link>
            <Link href="/flashcard?only=vocab" className={`rounded-md px-3 py-1.5 ${only === "vocab" ? "bg-primary-soft font-semibold text-primary" : "text-muted"}`}>
              Vocabulary
            </Link>
          </div>
        }
      />
      {due.length === 0 ? (
        <EmptyState icon={<Layers className="size-10" />} title={total ? "Semua kartu sudah direview" : "Belum ada kartu"}>
          {total ? (
            "Kembali lagi besok untuk review berikutnya."
          ) : (
            <>
              Buat flashcard dari <Link href="/materi" className="font-semibold text-primary">materi</Link> atau tambahkan kata di{" "}
              <Link href="/vocab" className="font-semibold text-primary">Vocabulary</Link>.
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
              source: c.kind === "vocab" ? "Vocabulary" : title.get(String(c.materialId)),
              vocab: c.kind === "vocab" && c.vocab ? { ipa: c.vocab.ipa ?? "", pos: c.vocab.pos ?? "", definition: c.vocab.definition ?? "", example: c.vocab.example ?? "", exampleId: c.vocab.exampleId ?? "" } : null,
            }))}
          />
        </div>
      )}
    </>
  );
}
