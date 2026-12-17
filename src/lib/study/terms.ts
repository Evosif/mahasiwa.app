import "server-only";
import { z } from "zod";
import { chatJSON } from "../ai";
import { Material } from "@/models/Material";
import { TermInsight } from "@/models/TermInsight";
import { splitChapters } from "../chapters";
import { userProfilePrompt } from "./profile";
import { PERSONAL_JSON, SYSTEM_BASE, noteSettingsOf } from "./shared";

const TermInsightSchema = z.object({
  simple: z.string(),
  example: z.string(),
  why: z.string(),
  confusion: z.string().default(""),
});
export type TermInsightData = z.infer<typeof TermInsightSchema>;

/**
 * "Pahami lebih dalam" di halaman Istilah: bantu mahasiswa MEMAHAMI istilah (arti sederhana, contoh nyata,
 * kenapa penting, yang sering tertukar), bukan menghafal definisinya. Disimpan per istilah. `null` = istilah tidak ada.
 */
export async function termInsight(materialId: string, userId: string, term: string): Promise<TermInsightData | null> {
  const key = term.trim().toLowerCase();
  const saved = await TermInsight.findOne({ materialId, userId, term: key }).select("simple example why confusion").lean();
  if (saved) return { simple: saved.simple ?? "", example: saved.example ?? "", why: saved.why ?? "", confusion: saved.confusion ?? "" };

  const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("title summary keyTerms").lean();
  const entry = m?.keyTerms?.find((k) => (k.term ?? "").trim().toLowerCase() === key);
  if (!m || !entry) return null;
  // Bab tempat istilah dipakai sebagai konteks (tanpa keterangan dalam kurung saat mencari)
  const needle = key.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const chapter = splitChapters(m.summary).chapters.find((c) => `${c.title} ${c.body}`.toLowerCase().includes(needle));
  const others = (m.keyTerms ?? []).map((k) => k.term).filter((t) => t && t.trim().toLowerCase() !== key).slice(0, 25);
  const profile = (await userProfilePrompt(userId)) + (await noteSettingsOf(materialId)).prompt;

  const data = await chatJSON(
    TermInsightSchema,
    [
      {
        role: "system",
        content: `${SYSTEM_BASE} Kali ini kamu dosen bergelar doktor yang sabar dan peduli: tujuanmu membuat mahasiswa benar-benar PAHAM sebuah istilah (bisa menjelaskan dan memakainya), bukan menghafal definisinya.${PERSONAL_JSON}${profile}`,
      },
      {
        role: "user",
        content: `Istilah: "${entry.term}" dari materi "${m.title}".
Definisi di materi: ${entry.definition ?? "-"}
Istilah lain di materi ini: ${others.join("; ") || "-"}

Isi JSON:
- "simple": 2–3 kalimat penjelasan dengan bahasa sehari-hari, seolah menjelaskan ke teman; boleh memecah istilahnya (asal kata/makna tiap bagian) bila membantu. Jangan mengulang definisi kata per kata.
- "example": 1 contoh nyata yang konkret (kejadian, kasus, angka sederhana, atau analogi kehidupan sehari-hari orang Indonesia) yang menunjukkan istilah itu bekerja. Sesuaikan dengan bidang materinya.
- "why": 1–2 kalimat: kenapa istilah ini penting untuk memahami materi ini / kaitannya dengan istilah lain di materi.
- "confusion": 1 kalimat tentang istilah atau salah paham yang sering tertukar dengannya beserta bedanya. Kosongkan ("") bila tidak ada yang relevan.
- Setia pada materi; jangan mengarang fakta, tahun, angka, atau tokoh. Tulis dalam bahasa yang sama dengan definisi.

Format JSON: {"simple":"...","example":"...","why":"...","confusion":"..."}

${chapter ? `CATATAN BAB "${chapter.title}" (konteks):\n${chapter.body.slice(0, 8000)}` : ""}`,
      },
    ],
    { temperature: 0.4, maxTokens: 1200, feature: "pahami-istilah" },
  );
  await TermInsight.updateOne({ materialId, userId, term: key }, { $set: data }, { upsert: true });
  return data;
}
