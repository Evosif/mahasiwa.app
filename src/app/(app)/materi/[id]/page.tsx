import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { StatusPoller } from "@/components/StatusPoller";
import { MaterialTabs } from "./MaterialTabs";
import { ErrorRetry } from "./ErrorRetry";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { Quiz, QuizAttempt } from "@/models/Quiz";
import { ChatThread } from "@/models/ChatThread";

export default async function MaterialPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const m = await Material.findOne({ _id: id, userId: user._id }).select("-text").lean();
  if (!m) notFound();

  const header = (
    <PageHeader
      title={m.title}
      description={m.fileName ?? undefined}
    />
  );
  if (m.status === "processing") return (<>{header}<StatusPoller id={id} /></>);
  if (m.status === "error") return (<>{header}<ErrorRetry id={id} error={m.error ?? ""} /></>);

  const [cards, dueIds, quizzes, thread] = await Promise.all([
    Flashcard.find({ materialId: id, userId: user._id, kind: { $ne: "vocab" } }).sort({ dueAt: 1 }).lean(),
    Flashcard.find({ materialId: id, userId: user._id, kind: { $ne: "vocab" }, dueAt: { $lte: new Date() } }).distinct("_id"),
    Quiz.find({ materialId: id, userId: user._id }).sort({ createdAt: -1 }).select("title difficulty questions createdAt").lean(),
    ChatThread.findOne({ materialId: id, userId: user._id, kind: "tutor" }).sort({ updatedAt: -1 }).lean(),
  ]);
  const attempts = await QuizAttempt.find({ quizId: { $in: quizzes.map((q) => q._id) } }).lean();
  const due = new Set(dueIds.map(String));

  return (
    <>
      {header}
      <MaterialTabs
        initialTab={tab}
        material={{
          id,
          title: m.title,
          subject: m.subject ?? "",
          summary: m.summary,
          keyTerms: (m.keyTerms ?? []).map((k) => ({ term: k.term ?? "", definition: k.definition ?? "" })),
          predictions: (m.predictions ?? []).map((p) => ({
            question: p.question ?? "", type: p.type ?? "", answer: p.answer ?? "", reason: p.reason ?? "",
          })),
          hasFile: !!m.filePath,
        }}
        cards={cards.map((c) => ({ id: String(c._id), front: c.front ?? "", back: c.back ?? "", due: due.has(String(c._id)) }))}
        quizzes={quizzes.map((q) => {
          const mine = attempts.filter((a) => String(a.quizId) === String(q._id));
          return {
            id: String(q._id),
            title: q.title ?? "Kuis",
            difficulty: q.difficulty,
            count: q.questions.length,
            best: mine.length ? Math.max(...mine.map((a) => a.score ?? 0)) : null,
            attempts: mine.length,
          };
        })}
        thread={
          thread
            ? {
                id: String(thread._id),
                messages: thread.messages.map((x) => ({ role: x.role as "user" | "assistant", content: x.content ?? "" })),
              }
            : null
        }
      />
    </>
  );
}
