import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { loadMaterial } from "@/lib/material";
import { splitChapters } from "@/lib/chapters";
import { quizTypeLabel } from "@/lib/quiz";
import { SectionHeader } from "../../SectionHeader";
import { QuizPlayer } from "./QuizPlayer";
import { Quiz } from "@/models/Quiz";

export const metadata = { title: "Kuis" };

export default async function QuizPage({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  if (!isValidObjectId(quizId)) notFound();
  const { user, m } = await loadMaterial(id);
  const quiz = await Quiz.findOne({ _id: quizId, materialId: id, userId: user._id }).lean();
  if (!quiz) notFound();
  const list = `/materi/${id}/kuis`;
  const titles = splitChapters(m.summary ?? "").chapters.map((c) => c.title);
  return (
    <>
      <SectionHeader
        id={id}
        material={m.title}
        back={{ href: list, label: "Daftar kuis" }}
        title={quiz.title ?? "Kuis"}
        description={`${quizTypeLabel(quiz.type)} · ${quiz.questions.length} soal · tingkat ${quiz.difficulty}`}
      />
      <QuizPlayer
        id={quizId}
        listHref={list}
        tutorHref={`/materi/${id}/tutor`}
        chapterHref={`/materi/${id}/bab`}
        chapterTitles={titles}
        questions={quiz.questions.map((q) => ({
          question: q.question ?? "",
          options: q.options ?? [],
          answerIndex: q.answerIndex ?? 0,
          ...(q.answer ? { answer: q.answer, accepted: q.accepted ?? [] } : {}),
          ...(typeof q.chapter === "number" ? { chapter: q.chapter } : {}),
          explanation: q.explanation ?? "",
        }))}
      />
    </>
  );
}
