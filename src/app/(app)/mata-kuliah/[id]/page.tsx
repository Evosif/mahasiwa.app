import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { ArrowLeft, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { SAME_NAME, countdown, daysUntil } from "@/lib/courses";
import { ExamDate } from "./ExamDate";
import { NewMaterialButton } from "@/components/NewMaterial";
import { FolderIcon } from "@/components/NoteIcons";
import { Course } from "@/models/Course";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";
import { MaterialTile, type MaterialCard } from "../../dashboard/MaterialGrid";
import { PredictionTile, type PredictionCard } from "../../ujian/PredictionList";

export const metadata = { title: "Mata Kuliah" };

const snippet = (md: string) => md.replace(/^#+\s.*$/gm, "").replace(/[*_`>#|-]/g, "").replace(/\s+/g, " ").trim().slice(0, 150);

function Section({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
  return (
    <section className="fade-up mt-9" style={{ animationDelay: "80ms" }}>
      <h2 className="mb-4 text-lg font-bold">
        {title} <span className="ml-1 text-sm font-semibold text-muted">{count}</span>
      </h2>
      {count ? (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
      ) : (
        <p className="rounded-3xl border-2 border-dashed border-line px-6 py-10 text-center text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const course = await Course.findOne({ _id: id, userId: user._id }).lean();
  if (!course) notFound();

  // Tanggal ujian dibaca lewat driver (field baru bisa belum dikenal schema server dev)
  const raw = await Course.collection.findOne({ _id: course._id }, { projection: { examDate: 1, examLabel: 1 } });
  const examDate = raw?.examDate instanceof Date ? raw.examDate : null;
  const examDays = examDate ? daysUntil(examDate) : null;
  const examLabel = String(raw?.examLabel ?? "UTS");

  const [materials, predictions] = await Promise.all([
    Material.find({ userId: user._id, subject: course.name })
      .collation(SAME_NAME)
      .sort({ createdAt: -1 })
      .select("title subject status createdAt fileName mimeType youtube.videoId summary")
      .lean(),
    ExamPrediction.find({ userId: user._id, subject: course.name })
      .collation(SAME_NAME)
      .sort({ createdAt: -1 })
      .select("title subject status sources items.topic createdAt")
      .lean(),
  ]);

  const notes: MaterialCard[] = materials.map((m) => ({
    id: String(m._id),
    title: m.title,
    subject: m.subject || "",
    type: m.youtube?.videoId ? "YouTube" : !m.fileName ? "Teks" : m.mimeType?.startsWith("image/") ? "Foto" : "Dokumen",
    status: m.status,
    snippet: snippet(m.summary ?? ""),
    chapters: (m.summary?.match(/^##\s/gm) ?? []).length,
    createdAt: new Date(m.createdAt).toISOString(),
  }));
  const exams: PredictionCard[] = predictions.map((p) => ({
    id: String(p._id),
    title: p.title,
    subject: p.subject ?? "",
    status: p.status,
    questions: p.items?.length ?? 0,
    files: p.sources?.length ?? 0,
    topics: [...new Set((p.items ?? []).map((i) => i.topic ?? "").filter(Boolean))].slice(0, 4),
    createdAt: new Date(p.createdAt).toISOString(),
  }));

  return (
    <>
      <Link href="/mata-kuliah" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Mata Kuliah
      </Link>

      <div className="fade-up flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="pop-in grid size-16 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
            <FolderIcon className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[26px] font-bold leading-tight sm:text-[30px]">{course.name}</h1>
            <p className="mt-0.5 text-muted">
              {notes.length} materi · {exams.length} ujian
            </p>
            <div className="mt-2">
              <ExamDate courseId={id} date={examDate ? examDate.toISOString() : null} label={examLabel} countdown={examDays === null ? null : countdown(examDays)} />
            </div>
          </div>
        </div>
        <NewMaterialButton
          subject={course.name}
          className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
        >
          <Plus className="size-5" /> Materi Baru
        </NewMaterialButton>
      </div>

      <Section title="Materi" count={notes.length} empty="Belum ada materi di mata kuliah ini.">
        {notes.map((m) => (
          <MaterialTile key={m.id} m={m} />
        ))}
      </Section>
      <Section title="Ujian" count={exams.length} empty="Belum ada ujian di mata kuliah ini.">
        {exams.map((p) => (
          <PredictionTile key={p.id} p={p} />
        ))}
      </Section>
    </>
  );
}
