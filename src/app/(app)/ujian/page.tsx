import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageBand } from "@/components/PageBand";
import { PREDICTION_CARD_FIELDS, toPredictionCard } from "@/lib/cards";
import { ExamPrediction } from "@/models/ExamPrediction";
import { NewPredictionButton } from "./NewPrediction";
import { PredictionList } from "./PredictionList";

export const metadata = { title: "Prediksi Soal Ujian" };

export default async function UjianPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  // VARIAN SEMENTARA: ?v=2 = dikelompokkan per mata kuliah di HP (untuk dibandingkan pemilik)
  const { v } = await searchParams;
  const user = await requireUser();
  const predictions = await ExamPrediction.find({ userId: user._id }).sort({ createdAt: -1 }).select(PREDICTION_CARD_FIELDS).lean();
  const items = predictions.map(toPredictionCard);
  const questions = items.reduce((n, p) => n + (p.status === "ready" ? p.questions : 0), 0);

  return (
    <>
      <PageBand
        pose="exam"
        title="Prediksi Soal Ujian"
        description="Unggah soal ujian lama, AI menebak soal yang mungkin keluar beserta kuncinya."
        stats={items.length ? [`${items.length} koleksi`, `${questions} soal prediksi`] : undefined}
        action={
          <NewPredictionButton className="hero-cta inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-primary-ink">
            <Plus className="size-5" strokeWidth={2.5} /> Buat Prediksi
          </NewPredictionButton>
        }
      />
      <PredictionList items={items} variant={v === "2" ? 2 : 1} />
    </>
  );
}
