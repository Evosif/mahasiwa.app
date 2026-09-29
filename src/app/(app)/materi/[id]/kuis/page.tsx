import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { isReadable, splitChapters } from "@/lib/chapters";
import { SectionHeader } from "../SectionHeader";
import { QuizPanel } from "./QuizPanel";
import { Quiz, QuizAttempt } from "@/models/Quiz";

export const metadata = { title: "Kuis" };

export default async function MaterialQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:kuis");
  const quizzes = await Quiz.find({ materialId: id, userId: user._id }).sort({ createdAt: -1 }).select("type difficulty chapters questions createdAt").lean();
  const attempts = await QuizAttempt.find({ quizId: { $in: quizzes.map((q) => q._id) } }).select("quizId score").lean();
  const read = m.readChapters ?? [];
  const chapters = splitChapters(m.summary ?? "").chapters.map((c, i) => ({ title: c.title, read: read.includes(i) && isReadable(c) }));

  return (
    // Kepala halaman & kartu satu kolom (dulu kepala rata kiri, kartu di tengah: terlihat tidak lurus)
    <div className="mx-auto max-w-3xl">
      {/* HP: kepala ringkas ada di dalam QuizPanel (layar penuh tanpa gulir) */}
      <div className="max-sm:hidden">
        <SectionHeader
          id={id}
          material={m.title}
          title="Kuis"
          description="Uji pemahamanmu. Salah itu wajar, pembahasannya yang bikin paham."
        />
      </div>
      <QuizPanel
        id={id}
        chapters={chapters}
        quizzes={quizzes.map((q) => {
          const mine = attempts.filter((a) => String(a.quizId) === String(q._id));
          return {
            id: String(q._id),
            type: q.type ?? "pg",
            difficulty: q.difficulty ?? "sedang",
            chapters: q.chapters ?? [],
            count: q.questions.length,
            best: mine.length ? Math.max(...mine.map((a) => a.score ?? 0)) : null,
            attempts: mine.length,
            date: new Date(q.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }),
          };
        })}
      />
    </div>
  );
}
