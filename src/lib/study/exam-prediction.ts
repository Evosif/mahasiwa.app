import "server-only";
import { z } from "zod";
import { chatJSON } from "../ai";
import { connectDB } from "../db";
import { ExamPrediction } from "@/models/ExamPrediction";
import { Material } from "@/models/Material";
import { awardXpOnce, XP } from "../xp";
import { userProfilePrompt } from "./profile";
import { SYSTEM_BASE, materialContext } from "./shared";

const ExamPredictionResult = z.object({
  analysis: z.string(),
  items: z
    .array(
      z.object({
        question: z.string(),
        type: z.string(),
        options: z.array(z.string()).default([]),
        answer: z.string(),
        reason: z.string(),
        chance: z.string().default("sedang"),
        topic: z.string().default(""),
      }),
    )
    .min(1),
});

/** Dijalankan setelah soal lama diunggah: analisis pola soal lalu prediksi soal baru + kunci jawaban. */
export async function processExamPrediction(predictionId: string) {
  await connectDB();
  const p = await ExamPrediction.findById(predictionId).lean();
  if (!p) return;
  try {
    // Tanda masih hidup untuk sapuan maintenance/poller selama AI bekerja.
    await ExamPrediction.updateOne({ _id: p._id, status: "processing" }, { $set: { updatedAt: new Date() } });
    const profile = await userProfilePrompt(String(p.userId));
    const material = p.materialId
      ? await Material.findOne({ _id: p.materialId, userId: p.userId, status: "ready" })
          .then((m) => (m ? materialContext(String(m._id), 25_000).catch(() => null) : null))
          .catch(() => null)
      : null;
    const result = await chatJSON(ExamPredictionResult, [
      { role: "system", content: SYSTEM_BASE + profile },
      {
        role: "user",
        content: `Kamu dosen berpengalaman yang menganalisis soal-soal ujian lama untuk memprediksi soal ujian berikutnya${p.subject ? ` mata kuliah "${p.subject}"` : ""}.

Tugas:
1. Analisis pola soal lama: topik yang sering keluar, bentuk soal (pilihan ganda/esai/hitungan/dll), tingkat kesulitan, dan gaya pertanyaan dosen.
2. Buat ${p.count} prediksi soal BARU yang paling mungkin keluar di ujian berikutnya. Ikuti bentuk dan gaya soal lama; jika soal lama pilihan ganda, buat pilihan ganda dengan 4–5 opsi. Jangan menyalin soal lama persis: variasikan angka, kasus, atau sudut pandangnya. Urutkan dari peluang keluar paling tinggi.
3. Tulis kunci jawaban lengkap beserta pembahasan langkah demi langkah untuk setiap soal.

Format JSON:
{"analysis":"Markdown singkat (maks ±150 kata) berisi poin-poin: topik yang sering muncul, bentuk soal, dan saran fokus belajar","items":[{"question":"teks soal (boleh Markdown)","type":"pilihan ganda|esai|hitungan|isian|benar-salah","options":["A. ...","B. ...","C. ...","D. ..."],"answer":"kunci jawaban + pembahasan dalam Markdown","reason":"alasan singkat soal ini mungkin keluar, merujuk pola soal lama","chance":"tinggi|sedang","topic":"topik singkat (2-4 kata)"}]}
Isi "options" dengan [] bila soal bukan pilihan ganda.
${p.notes ? `\nCATATAN DARI MAHASISWA (kisi-kisi/pesan dosen, prioritaskan):\n${p.notes}\n` : ""}
SOAL UJIAN LAMA:
${p.text.slice(0, 45_000)}${material ? `\n\nMATERI PENDUKUNG ("${material.title}"):\n${material.text}` : ""}`,
      },
    ], { think: true, maxTokens: 16000, feature: "prediksi-ujian" });
    // updateOne (bukan save) agar tidak melempar error bila prediksi dihapus saat AI masih bekerja.
    const saved = await ExamPrediction.updateOne(
      { _id: p._id },
      { $set: { analysis: result.analysis, items: result.items, status: "ready", updatedAt: new Date() }, $unset: { error: 1 } },
    );
    if (saved.matchedCount)
      await awardXpOnce(ExamPrediction.collection, p._id, String(p.userId), XP.examPrediction).catch((err) => console.error("awardXpOnce", err));
  } catch (err) {
    console.error("processExamPrediction", err);
    await ExamPrediction.updateOne(
      { _id: p._id, status: "processing" },
      { $set: { status: "error", error: err instanceof Error ? err.message : String(err) } },
    ).catch(() => {});
  }
}
