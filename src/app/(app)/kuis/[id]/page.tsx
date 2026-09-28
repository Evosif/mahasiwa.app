import { notFound, redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { Quiz } from "@/models/Quiz";

/** Alamat lama kuis; sekarang kuis dibuka di dalam materinya supaya menu Materi di sidebar tetap tampil. */
export default async function OldQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const quiz = await Quiz.findOne({ _id: id, userId: user._id }).select("materialId").lean();
  if (!quiz) notFound();
  redirect(`/materi/${quiz.materialId}/kuis/${id}`);
}
