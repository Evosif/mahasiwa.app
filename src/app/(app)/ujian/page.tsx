import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { PREDICTION_CARD_FIELDS, toPredictionCard } from "@/lib/cards";
import { ExamPrediction } from "@/models/ExamPrediction";
import { NewPredictionButton } from "./NewPrediction";
import { PredictionList } from "./PredictionList";

export const metadata = { title: "Prediksi Soal Ujian" };

export default async function UjianPage() {
  const user = await requireUser();
  const predictions = await ExamPrediction.find({ userId: user._id }).sort({ createdAt: -1 }).select(PREDICTION_CARD_FIELDS).lean();
  const items = predictions.map(toPredictionCard);

  return (
    <>
      <PageHeader
        title="Prediksi Soal Ujian"
        description="Unggah soal ujian lama, biarkan AI memprediksi soal & kunci jawaban."
        action={
          <NewPredictionButton
            className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
          >
            <Plus className="size-5" /> Buat Prediksi
          </NewPredictionButton>
        }
      />
      <PredictionList items={items} />
    </>
  );
}
