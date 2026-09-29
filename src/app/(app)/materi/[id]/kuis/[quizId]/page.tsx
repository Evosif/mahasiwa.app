import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { loadMaterial } from "@/lib/material";
import { splitChapters } from "@/lib/chapters";
import { quizTypeLabel } from "@/lib/quiz";
import { SectionHeader } from "../../SectionHeader";
import { QuizPlayer, type LastAttempt } from "./QuizPlayer";
import { Quiz, QuizAttempt } from "@/models/Quiz";

export const metadata = { title: "Kuis" };

export default async function QuizPage({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  if (!isValidObjectId(quizId)) notFound();
  const { user, m } = await loadMaterial(id);
  const quiz = await Quiz.findOne({ _id: quizId, materialId: id, userId: user._id }).lean();
  if (!quiz) notFound();
  const list = `/materi/${id}/kuis`;
  const titles = splitChapters(m.summary ?? "").chapters.map((c) => c.title);
  const n = quiz.questions.length;

  // Kuis yang sudah dikerjakan dibuka ke hasil terakhirnya; mengerjakan ulang dari tombol di hasil
  const attempts = await QuizAttempt.find({ quizId, userId: user._id }).sort({ createdAt: -1 }).select("answers score total createdAt").lean();
  const recent = attempts[0];
  const last: LastAttempt | null =
    recent && Array.isArray(recent.answers) && recent.answers.length === n
      ? {
          answers: recent.answers.map((a) => (typeof a === "number" || typeof a === "string" ? a : null)),
          score: recent.score ?? 0,
          total: recent.total ?? n,
          date: new Date(recent.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }),
          best: Math.max(...attempts.map((a) => a.score ?? 0)),
          attempts: attempts.length,
        }
      : null;
  const chapters = quiz.chapters?.length ? `Bab ${quiz.chapters.map((c) => c + 1).join(", ")}` : "Semua bab";

  return (
    // Kepala halaman & isi satu kolom supaya lurus
    <div className="mx-auto max-w-2xl">
      <SectionHeader
        id={id}
        material={m.title}
        back={{ href: list, label: "Daftar kuis" }}
        title={`Kuis ${quizTypeLabel(quiz.type)}`}
        description={`${n} soal · tingkat ${quiz.difficulty} · ${chapters}`}
      />
      <QuizPlayer
        id={quizId}
        listHref={list}
        tutorHref={`/materi/${id}/tutor`}
        chapterHref={`/materi/${id}/bab`}
        chapterTitles={titles}
        last={last}
        flashcardHref={`/materi/${id}/flashcard`}
        questions={quiz.questions.map((q) => ({
          question: q.question ?? "",
          options: q.options ?? [],
          answerIndex: q.answerIndex ?? 0,
          ...(q.answer ? { answer: q.answer, accepted: q.accepted ?? [] } : {}),
          ...(typeof q.chapter === "number" ? { chapter: q.chapter } : {}),
          explanation: q.explanation ?? "",
        }))}
      />
    </div>
  );
}
