import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { AlertCircle, ArrowLeft, FileText, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { parseAnalysis } from "@/lib/exam-analysis";
import { IconChip, PageHeader } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { MathText } from "@/components/MathText";
import { StatusPoller } from "@/components/StatusPoller";
import { ExamPrediction } from "@/models/ExamPrediction";
import { PredictionActions, RegenerateButton } from "./PredictionActions";
import { PredictionView } from "./PredictionView";

export const metadata = { title: "Prediksi Soal Ujian" };

export default async function PredictionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const p = await ExamPrediction.findOne({ _id: id, userId: user._id }).select("-text").lean();
  if (!p) notFound();

  const items = (p.items ?? []).map((i) => ({
    question: i.question ?? "",
    type: i.type ?? "",
    options: i.options ?? [],
    answer: i.answer ?? "",
    reason: i.reason ?? "",
    chance: i.chance ?? "",
    topic: i.topic ?? "",
  }));
  const sources = p.sources?.map((s) => s.name ?? "").filter(Boolean) ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/ujian" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" /> Semua prediksi
      </Link>
      <PageHeader
        title={p.title}
        description={`${p.subject || "Tanpa mata kuliah"} · dibuat ${formatDate(p.createdAt)}`}
        action={<PredictionActions id={id} title={p.title} ready={p.status === "ready"} />}
      />

      {p.status === "processing" ? (
        <StatusPoller
          id={id}
          endpoint={`/api/exam-predictions/${id}`}
          title="AI sedang menganalisis soal ujianmu…"
          description="Pola soal lama dianalisis, lalu prediksi soal dan kunci jawabannya disusun. Biasanya 30 detik – 2 menit. Halaman akan diperbarui otomatis."
        />
      ) : p.status === "error" ? (
        <div className="flex flex-col items-center rounded-3xl border-2 border-line bg-card px-6 py-12 text-center">
          <IconChip tone="danger" className="size-14">
            <AlertCircle className="size-6" />
          </IconChip>
          <p className="mt-4 text-lg font-bold">Prediksi gagal dibuat</p>
          <p className="mt-1 max-w-md text-sm text-muted">AI sedang sibuk atau terjadi gangguan. Soal yang kamu unggah masih tersimpan, jadi tinggal coba lagi.</p>
          <div className="mt-5">
            <RegenerateButton id={id} label="Coba lagi" variant="primary" />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <section className="rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <IconChip tone="sun" className="size-10">
                <Sparkles className="size-[18px]" />
              </IconChip>
              <div className="min-w-0">
                <h2 className="text-lg font-bold">Pola Soal Ujian</h2>
                <p className="text-xs text-muted">Hasil analisis AI dari soal lama yang kamu unggah</p>
              </div>
            </div>
            <AnalysisBody analysis={p.analysis} />
            {sources.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5 border-t-2 border-line pt-4">
                {sources.map((name, i) => (
                  <span key={i} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-raised px-3 py-1 text-[11px] text-muted">
                    <FileText className="size-3.5 shrink-0" />
                    <span className="truncate">{name}</span>
                  </span>
                ))}
              </div>
            )}
          </section>
          <PredictionView items={items} />
        </div>
      )}
    </div>
  );
}

/** Analisis AI biasanya poin-poin berbullet: render sebagai daftar rapi; selain itu Markdown biasa. */
function AnalysisBody({ analysis }: { analysis: string }) {
  const parsed = parseAnalysis(analysis ?? "");
  if (!parsed) return <Markdown className="prose-sm mt-4">{analysis}</Markdown>;
  return (
    <div className="mt-4 space-y-3.5">
      {parsed.intro && (
        <p className="text-sm leading-relaxed text-muted">
          <MathText text={parsed.intro} />
        </p>
      )}
      {parsed.points.map((pt, i) => (
        <div key={i} className="flex gap-3">
          <span className="mt-[7px] size-2 shrink-0 rounded-full bg-sun" />
          <div className="min-w-0">
            {pt.label && <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{pt.label}</p>}
            {pt.text && (
              <p className="text-sm leading-relaxed">
                <MathText text={pt.text} />
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
