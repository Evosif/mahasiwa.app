import "server-only";
import { z } from "zod";
import { Types } from "mongoose";
import { chat, chatJSON } from "../ai";
import { Material } from "@/models/Material";
import { splitChapters, type Chapter } from "../chapters";
import { userProfilePrompt } from "./profile";
import { PERSONAL_JSON, SYSTEM_BASE, cleanMarkdown, matchTopic, materialContext } from "./shared";

const PredictionSchema = z.object({
  items: z
    .array(
      z.object({
        question: z.string(),
        type: z.string(),
        chapter: z.string().default(""),
        likelihood: z.string().default("sedang"),
        hint: z.string().default(""),
        points: z.array(z.string()).default([]),
        outline: z.string().default(""),
        reason: z.string().default(""),
      }),
    )
    .min(1),
});

/** Tingkat berpikir soal (taksonomi Bloom) yang dikenali halaman Prediksi Soal. */
const PREDICTION_LEVELS = ["memahami", "menerapkan", "menganalisis", "mengevaluasi", "menghitung"] as const;

/** Satu kelompok bab → beberapa soal (tanpa contoh jawaban supaya cepat). */
async function predictBatch(o: { material: string; chapters: Chapter[]; count: number; profile: string }) {
  const per = Math.floor(18_000 / Math.max(o.chapters.length, 1));
  const notes = o.chapters.map((c) => `## ${c.title}\n${c.body.slice(0, per)}`).join("\n\n");
  const { items } = await chatJSON(
    PredictionSchema,
    [
      { role: "system", content: SYSTEM_BASE + PERSONAL_JSON + o.profile },
      {
        role: "user",
        content: `Kamu dosen berpengalaman yang menyusun UTS/UAS dari materi "${o.material}". Buat ${o.count} soal esai/uraian yang paling mungkin keluar dari bab-bab di bawah DAN melatih pemahaman, bukan hafalan.

Aturan:
- Sebar ke bab-bab yang berbeda; tulis judul babnya persis di "chapter".
- "type" = tingkat berpikir, salah satu dari: ${PREDICTION_LEVELS.join(", ")}. Paling banyak 1 soal "memahami"; sisanya menerapkan, menganalisis, mengevaluasi, atau menghitung (hanya bila materinya memang kuantitatif).
- Pakai kata kerja operasional seperti soal dosen Indonesia (Jelaskan, Bandingkan, Analisislah, Berikan contoh, Hitunglah, Menurut pendapatmu …, Bagaimana jika …). Soal harus bisa dijawab dari catatan.
- "likelihood": "tinggi" atau "sedang". "reason": 1 kalimat singkat kenapa soal ini mungkin keluar.
- "hint": 1 kalimat petunjuk arah berpikir tanpa membocorkan jawaban.
- "points": 3–4 poin singkat yang dicari dosen saat menilai (rubrik).
- "outline": kerangka jawaban 3–4 langkah singkat dipisah " → ".
- Ringkas saja; jangan menulis contoh jawaban.
- Semua rumus, notasi, dan simbol matematika/logika/himpunan/statistika (mis. $(P \\lor \\neg Q) \\to (\\neg P \\land Q)$, $a \\in A$, $\\{(a,b) \\mid a < b\\}$, $\\frac{x}{y}$) WAJIB LaTeX $...$ di "question", "hint", "points", dan "outline"; jangan memakai simbol Unicode (∨, ¬, ∈, →) untuk notasi. Karena ini JSON, tiap backslash LaTeX ditulis ganda (\\\\lor, \\\\frac). Kode program, tag HTML/XML, atribut, nama berkas, dan perintah BUKAN rumus: tulis dalam backtick (mis. \`<head>\`, \`target="_blank"\`), jangan di dalam $...$ dan jangan diberi backslash.

Format JSON: {"items":[{"question":"...","type":"menganalisis","chapter":"judul bab","likelihood":"tinggi","reason":"...","hint":"...","points":["..."],"outline":"... → ..."}]}

CATATAN BAB:
${notes}`,
      },
    ],
    // Groq dulu supaya cepat (permintaan pemilik), DeepSeek otomatis jadi cadangan bila Groq gagal
    { temperature: 0.5, maxTokens: 2500, fast: true, feature: "buat-soal" },
  );
  return items;
}

/**
 * Prediksi soal ujian materi, disusun seperti dosen menyusun UTS/UAS: tersebar ke bab penting, tingkat berpikir
 * beragam (bukan hafalan), tiap soal membawa perancah belajar: petunjuk → kerangka → rubrik. Sumbernya catatan bab.
 * Supaya cepat: lewat Groq (cadangan DeepSeek), dua kelompok bab dikerjakan bersamaan, dan contoh jawaban A
 * baru dibuat saat kuncinya dibuka (predictionAnswer).
 */
export async function generatePredictions(materialId: string, userId: string) {
  const m = await Material.findById(materialId).select("title summary").lean();
  let chapters = splitChapters(m?.summary ?? "").chapters;
  if (!chapters.length) {
    const ctx = await materialContext(materialId, 20_000);
    chapters = [{ title: ctx.title, body: ctx.text }];
  }
  const profile = await userProfilePrompt(userId);
  const half = Math.ceil(chapters.length / 2);
  const groups = chapters.length >= 4 ? [chapters.slice(0, half), chapters.slice(half)] : [chapters];
  const results = await Promise.allSettled(
    groups.map((g) => predictBatch({ material: m?.title ?? "", chapters: g, count: groups.length === 2 ? 4 : 8, profile })),
  );
  const items = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (!items.length) throw (results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined)?.reason ?? new Error("AI gagal membuat soal");
  const titles = chapters.map((c) => c.title);
  return items.slice(0, 8).map((p) => ({
    ...p,
    type: (PREDICTION_LEVELS as readonly string[]).includes(p.type.toLowerCase()) ? p.type.toLowerCase() : "memahami",
    likelihood: p.likelihood.toLowerCase() === "tinggi" ? "tinggi" : "sedang",
    chapter: matchTopic(p.chapter, titles) || p.chapter,
    points: p.points.slice(0, 5),
    answer: "",
  }));
}

type StoredPrediction = { question?: string; type?: string; points?: string[]; answer?: string; chapter?: string };

/** Prediksi ke-`index` milik pengguna + catatan bab-nya (acuan jawaban & penilaian). */
async function predictionWithChapter(materialId: string, userId: string, index: number) {
  const raw = await Material.collection.findOne(
    { _id: new Types.ObjectId(materialId), userId: new Types.ObjectId(userId) },
    { projection: { summary: 1, predictions: 1 } },
  );
  const p = (raw?.predictions as StoredPrediction[] | undefined)?.[index];
  if (!raw || !p?.question) return null;
  const chapter = splitChapters(String(raw.summary ?? "")).chapters.find((c) => c.title.toLowerCase() === (p.chapter ?? "").toLowerCase());
  return { p, chapter };
}

/** Contoh jawaban bernilai A untuk satu prediksi soal: dibuat saat kunci pertama kali dibuka, lalu disimpan. */
export async function predictionAnswer(materialId: string, userId: string, index: number): Promise<string | null> {
  const found = await predictionWithChapter(materialId, userId, index);
  if (!found) return null;
  const { p, chapter } = found;
  if (p.answer?.trim()) return p.answer;
  const profile = await userProfilePrompt(userId);
  const raw = await chat(
    [
      { role: "system", content: `${SYSTEM_BASE} Kali ini kamu dosen yang menulis contoh jawaban esai bernilai A sebagai bahan belajar mahasiswa.${profile}` },
      {
        role: "user",
        content: `SOAL: ${p.question}
RUBRIK: ${(p.points ?? []).join("; ") || "-"}

Tulis contoh jawaban bernilai A dalam Markdown, 150–250 kata: paragraf yang mengalir, penuhi rubrik, sertakan alasan dan contoh konkret. Untuk soal hitungan tunjukkan langkahnya dengan LaTeX. Langsung tulis jawabannya tanpa kalimat pembuka dan tanpa mengulang soal. Setia pada catatan.
${chapter ? `\nCATATAN BAB "${chapter.title}":\n${chapter.body.slice(0, 12_000)}` : ""}`,
      },
    ],
    { think: p.type === "menghitung", temperature: 0.4, maxTokens: 1500, feature: "kunci-soal" },
  );
  const answer = cleanMarkdown(raw);
  await Material.collection.updateOne(
    { _id: new Types.ObjectId(materialId), userId: new Types.ObjectId(userId) },
    { $set: { [`predictions.${index}.answer`]: answer } },
  );
  return answer;
}

const GradeSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  summary: z.string(),
  covered: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  tip: z.string().default(""),
});
export type PredictionGrade = z.infer<typeof GradeSchema>;

/**
 * Nilai jawaban mahasiswa untuk satu prediksi soal seperti dosen yang adil: berdasarkan gagasan & penalaran
 * terhadap rubrik (`points`), bukan kemiripan kata dengan contoh jawaban. `null` = soal tidak ada.
 */
export async function gradePrediction(materialId: string, userId: string, index: number, answer: string): Promise<PredictionGrade | null> {
  const found = await predictionWithChapter(materialId, userId, index);
  if (!found) return null;
  const { p, chapter } = found;
  const profile = await userProfilePrompt(userId);
  const out = await chatJSON(
    GradeSchema,
    [
      {
        role: "system",
        content: `${SYSTEM_BASE} Kali ini kamu dosen yang adil, teliti, dan membangun: menilai jawaban esai mahasiswa lalu memberi masukan yang membuatnya lebih paham dan lebih siap ujian.${profile}`,
      },
      {
        role: "user",
        content: `SOAL: ${p.question}

RUBRIK (poin yang dicari dosen):
${(p.points ?? []).map((x) => `- ${x}`).join("\n") || "-"}

${p.answer?.trim() ? `CONTOH JAWABAN BERNILAI A (acuan, bukan satu-satunya jawaban benar):\n${p.answer}\n` : ""}${chapter ? `\nCATATAN BAB "${chapter.title}" (acuan kebenaran):\n${chapter.body.slice(0, 12_000)}\n` : ""}
JAWABAN MAHASISWA:
${answer}

Aturan penilaian:
- Nilai gagasan, ketepatan konsep, dan penalaran terhadap rubrik. Jangan menilai kemiripan kata dengan contoh jawaban. Jawaban poin-poin atau bahasa santai tetap sah.
- "score" 0–100 (85+ = setara A, 70–84 = B, 55–69 = C, di bawahnya belum lulus).
- "summary": 1–2 kalimat hangat: kekuatan jawabannya + hal terpenting yang perlu diperbaiki.
- "covered": maks. 4 poin rubrik yang sudah terpenuhi (sebut spesifik apa yang ia tulis).
- "missing": maks. 3 poin rubrik yang belum ada atau masih keliru, masing-masing dengan penjelasan singkat isinya.
- "tip": 1–2 kalimat saran konkret agar nilainya naik (struktur, contoh, ketajaman argumen, langkah hitungan).
- Jangan mengarang di luar materi. Tulis dalam bahasa yang sama dengan jawaban mahasiswa.

Format JSON: {"score":0,"summary":"...","covered":["..."],"missing":["..."],"tip":"..."}`,
      },
    ],
    { think: p.type === "menghitung", temperature: 0.2, maxTokens: 1500, feature: "jawab-soal" },
  );
  return { ...out, score: Math.round(out.score), covered: out.covered.slice(0, 4), missing: out.missing.slice(0, 3) };
}
