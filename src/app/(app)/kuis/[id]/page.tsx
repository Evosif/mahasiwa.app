import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { QuizPlayer } from "./QuizPlayer";
import { Quiz } from "@/models/Quiz";

export const metadata = { title: "Kuis" };

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const quiz = await Quiz.findOne({ _id: id, userId: user._id }).lean();
  if (!quiz) notFound();
  return (
    <>
      <Link href={`/materi/${quiz.materialId}`} className="mb-2 inline-block text-sm font-semibold text-primary">
        ← Kembali ke materi
      </Link>
      <PageHeader title={quiz.title ?? "Kuis"} description={`${quiz.questions.length} soal · tingkat ${quiz.difficulty}`} />
      <QuizPlayer
        id={id}
        questions={quiz.questions.map((q) => ({
          question: q.question ?? "",
          options: q.options,
          answerIndex: q.answerIndex ?? 0,
          explanation: q.explanation ?? "",
        }))}
      />
    </>
  );
}
