import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { ArrowLeft, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { SAME_NAME, countdown, daysUntil } from "@/lib/courses";
import { MATERIAL_CARD_FIELDS, PREDICTION_CARD_FIELDS, toMaterialCard, toPredictionCard } from "@/lib/cards";
import { ExamDate } from "./ExamDate";
import { NewMaterialButton } from "@/components/NewMaterial";
import { FlatFolder, FlatIcon, toneFor } from "@/components/FlatIcon";
import { NewPredictionButton } from "../../ujian/NewPrediction";
import { Course } from "@/models/Course";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";
import { MaterialTile } from "../../dashboard/MaterialGrid";
import { PredictionTile } from "../../ujian/PredictionList";

export const metadata = { title: "Mata Kuliah" };

/** Bagian Materi / Ujian: label kecil berhuruf kapital (gaya Dashboard), kartu, atau kotak kosong ringkas + aksi. */
function Section({ title, count, empty, delay, children }: { title: string; count: number; empty: React.ReactNode; delay: number; children: React.ReactNode }) {
  return (
    <section className="fade-up mt-9" style={{ animationDelay: `${delay}ms` }}>
      <h2 className="mb-3 font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted">
        {title} <span className="tabular ml-1">{count}</span>
      </h2>
      {count ? (
        <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-line px-6 py-8 text-center text-sm text-muted sm:flex-row sm:text-left">
          {empty}
        </div>
      )}
    </section>
  );
}

const emptyAction = "press shrink-0 rounded-full bg-primary-soft px-4 py-2 text-[13px] font-bold text-primary transition-colors hover:brightness-95 pointer-coarse:min-h-11 sm:ml-auto";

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
      .select(MATERIAL_CARD_FIELDS)
      .lean(),
    ExamPrediction.find({ userId: user._id, subject: course.name })
      .collation(SAME_NAME)
      .sort({ createdAt: -1 })
      .select(PREDICTION_CARD_FIELDS)
      .lean(),
  ]);

  const notes = materials.map(toMaterialCard);
  const exams = predictions.map(toPredictionCard);

  return (
    <>
      <Link href="/mata-kuliah" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Mata Kuliah
      </Link>

      <div className="fade-up flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <FlatFolder tone={toneFor(id)} className="pop-in size-16" />
          <div className="min-w-0">
            <h1 className="truncate text-[26px] font-bold leading-tight sm:text-[30px]">{course.name}</h1>
            <p className="mt-0.5 text-muted">
              {notes.length} materi · {exams.length} prediksi ujian
            </p>
            <div className="mt-2">
              {/* Ujian yang sudah lewat tidak dihitung mundur lagi ("hari ini"); pil kembali mengajak mengatur tanggal berikutnya */}
              <ExamDate courseId={id} date={examDate ? examDate.toISOString() : null} label={examLabel} countdown={examDays === null || examDays < 0 ? null : countdown(examDays)} />
            </div>
          </div>
        </div>
        <NewMaterialButton
          subject={course.name}
          className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-on-primary transition hover:brightness-105 sm:px-6"
        >
          <Plus className="size-5" strokeWidth={2.5} /> Materi Baru
        </NewMaterialButton>
      </div>

      <Section
        title="Materi"
        count={notes.length}
        delay={80}
        empty={
          <>
            <FlatIcon name="book" className="size-10" />
            <span>Belum ada materi di mata kuliah ini.</span>
            <NewMaterialButton subject={course.name} className={emptyAction}>
              Upload materi
            </NewMaterialButton>
          </>
        }
      >
        {notes.map((m) => (
          <MaterialTile key={m.id} m={m} />
        ))}
      </Section>
      <Section
        title="Prediksi ujian"
        count={exams.length}
        delay={120}
        empty={
          <>
            <FlatIcon name="exam" className="size-10" />
            <span>Punya soal ujian tahun lalu? Jadikan prediksi soal untuk mata kuliah ini.</span>
            <NewPredictionButton subject={course.name} className={emptyAction}>
              Buat prediksi
            </NewPredictionButton>
          </>
        }
      >
        {exams.map((p) => (
          <PredictionTile key={p.id} p={p} />
        ))}
      </Section>
    </>
  );
}
