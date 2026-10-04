import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { splitChapters } from "@/lib/chapters";
import { SectionHeader } from "../SectionHeader";
import { PredictionPanel, type Prediction } from "./PredictionPanel";

export const metadata = { title: "Latihan Soal Ujian" };

// Prediksi versi lama memakai jenis soal lama; samakan ke tingkat berpikir (Bloom)
const OLD_TYPES: Record<string, string> = { konsep: "memahami", penerapan: "menerapkan", analisis: "menganalisis", hitungan: "menghitung" };

type Raw = {
  question?: string | null;
  type?: string | null;
  answer?: string | null;
  reason?: string | null;
  chapter?: string | null;
  likelihood?: string | null;
  hint?: string | null;
  points?: string[] | null;
  outline?: string | null;
  attempt?: Prediction["attempt"];
};

export default async function MaterialPredictionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:prediksi");
  const chapters = splitChapters(m.summary ?? "").chapters.map((c) => c.title);

  const predictions: Prediction[] = ((m.predictions ?? []) as Raw[])
    .filter((p) => p.question)
    .map((p) => {
      const type = (p.type ?? "").toLowerCase();
      const at = p.chapter ? chapters.findIndex((t) => t.toLowerCase() === p.chapter!.toLowerCase()) : -1;
      return {
        question: p.question ?? "",
        level: OLD_TYPES[type] ?? (type || "memahami"),
        likelihood: p.likelihood === "tinggi" ? "tinggi" : "sedang",
        reason: p.reason ?? "",
        hint: p.hint ?? "",
        points: p.points ?? [],
        outline: p.outline ?? "",
        answer: p.answer ?? "",
        chapter: at >= 0 ? { n: at + 1, title: chapters[at] } : null,
        attempt: p.attempt
          ? {
              answer: p.attempt.answer ?? "",
              score: Number(p.attempt.score) || 0,
              summary: p.attempt.summary ?? "",
              covered: p.attempt.covered ?? [],
              missing: p.attempt.missing ?? [],
              tip: p.attempt.tip ?? "",
            }
          : null,
      };
    });

  return (
    <div className="mx-auto max-w-3xl">
      <SectionHeader
        id={id}
        material={m.title}
        title="Latihan Soal Ujian"
        description="Latihan menjawab soal yang mungkin keluar di UTS/UAS, lalu dinilai seperti dosen menilai."
      />
      <PredictionPanel id={id} predictions={predictions} />
    </div>
  );
}
