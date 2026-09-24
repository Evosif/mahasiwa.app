import Link from "next/link";
import { ArrowRight, ClipboardList, Layers, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { EmptyState, IconChip, PageHeader } from "@/components/ui";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { Quiz, QuizAttempt } from "@/models/Quiz";
import { QuizStarter } from "./QuizStarter";

export const metadata = { title: "Ujian" };

export default async function UjianPage() {
  const user = await requireUser();
  const [materials, due, quizzes] = await Promise.all([
    Material.find({ userId: user._id, status: "ready" }).sort({ createdAt: -1 }).select("title subject predictions").lean(),
    Flashcard.countDocuments({ userId: user._id, dueAt: { $lte: new Date() } }),
    Quiz.find({ userId: user._id }).sort({ createdAt: -1 }).limit(40).select("materialId difficulty questions createdAt").lean(),
  ]);
  const attempts = await QuizAttempt.find({ quizId: { $in: quizzes.map((q) => q._id) } }).select("quizId score total").lean();
  const titles = new Map(materials.map((m) => [String(m._id), m.title]));
  const withPred = materials.filter((m) => (m.predictions?.length ?? 0) > 0);

  const rows = quizzes.map((q) => {
    const mine = attempts.filter((a) => String(a.quizId) === String(q._id));
    const best = mine.length ? Math.max(...mine.map((a) => Math.round(((a.score ?? 0) / (a.total || 1)) * 100))) : null;
    return { id: String(q._id), material: titles.get(String(q.materialId)) ?? "Materi", count: q.questions.length, difficulty: q.difficulty, best, tries: mine.length, createdAt: q.createdAt };
  });

  return (
    <>
      <PageHeader title="Ujian" description="Latih dirimu sebelum ujian sungguhan — kuis dari materimu, review kartu hafalan, dan prediksi soal UTS/UAS." />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <QuizStarter materials={materials.map((m) => ({ id: String(m._id), title: m.title, subject: m.subject ?? "" }))} />

        <div className="grid gap-4">
          <Link href="/flashcard" className="group flex items-center gap-4 rounded-2xl border border-line bg-card p-5 transition hover:border-primary/50">
            <IconChip tone="success">
              <Layers className="size-5" />
            </IconChip>
            <div className="min-w-0 flex-1">
              <p className="font-bold">Review Kartu</p>
              <p className="text-sm text-muted">{due > 0 ? `${due} kartu siap direview hari ini` : "Tidak ada kartu jatuh tempo"}</p>
            </div>
            <ArrowRight className="size-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
          <div className="rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center gap-4">
              <IconChip tone="info">
                <Sparkles className="size-5" />
              </IconChip>
              <div>
                <p className="font-bold">Prediksi Soal</p>
                <p className="text-sm text-muted">Soal esai yang mungkin keluar + kunci jawaban</p>
              </div>
            </div>
            {withPred.length === 0 ? (
              <p className="mt-4 text-sm text-muted">Buka materi → tab <b className="text-ink">Prediksi Soal</b> untuk membuat prediksi.</p>
            ) : (
              <ul className="mt-4 space-y-1">
                {withPred.slice(0, 4).map((m) => (
                  <li key={String(m._id)}>
                    <Link href={`/materi/${m._id}?tab=prediksi`} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-raised">
                      <span className="truncate">{m.title}</span>
                      <span className="shrink-0 text-xs text-muted">{m.predictions?.length} soal</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <h2 className="mb-4 mt-10 text-2xl font-bold">Riwayat Kuis</h2>
      {rows.length === 0 ? (
        <EmptyState icon={<ClipboardList />} title="Belum ada kuis">
          Pilih materi di atas lalu buat kuis pertamamu.
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          {rows.map((r, i) => (
            <Link key={r.id} href={`/kuis/${r.id}`} className={`flex items-center gap-4 px-5 py-4 transition hover:bg-raised ${i ? "border-t border-line" : ""}`}>
              <span
                className={`grid size-12 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  r.best === null ? "bg-raised text-muted" : r.best >= 70 ? "bg-success-soft text-success" : "bg-primary-soft text-primary"
                }`}
              >
                {r.best === null ? "–" : `${r.best}%`}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{r.material}</p>
                <p className="text-sm text-muted">
                  {r.count} soal · <span className="capitalize">{r.difficulty}</span> · {r.tries ? `${r.tries}× dikerjakan` : "belum dikerjakan"}
                </p>
              </div>
              <span className="hidden shrink-0 text-sm text-muted sm:block">{timeAgo(r.createdAt)}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
