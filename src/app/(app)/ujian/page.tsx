import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ExamPrediction } from "@/models/ExamPrediction";
import { Material } from "@/models/Material";
import { NewPredictionButton } from "./NewPrediction";
import { PredictionList } from "./PredictionList";

export const metadata = { title: "Prediksi Soal Ujian" };

export default async function UjianPage() {
  const user = await requireUser();
  const [predictions, materials] = await Promise.all([
    ExamPrediction.find({ userId: user._id }).sort({ createdAt: -1 }).select("title subject status sources items.topic createdAt").lean(),
    Material.find({ userId: user._id, status: "ready" }).sort({ createdAt: -1 }).select("title subject").lean(),
  ]);

  const materialOptions = materials.map((m) => ({ id: String(m._id), title: m.title, subject: m.subject ?? "" }));
  const items = predictions.map((p) => ({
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
      <PageHeader
        title="Prediksi Soal Ujian"
        description="Unggah soal ujian lama, biarkan AI memprediksi soal & kunci jawaban."
        action={
          <NewPredictionButton
            materials={materialOptions}
            className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
          >
            <Plus className="size-5" /> Buat Prediksi
          </NewPredictionButton>
        }
      />
      <PredictionList items={items} materials={materialOptions} />
    </>
  );
}
