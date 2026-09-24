import "server-only";
import { z } from "zod";
import { chat, chatJSON, type ChatMessage } from "./ai";
import { chunkText } from "./chunk";
import { connectDB } from "./db";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { User } from "@/models/User";
import { preferencesPrompt } from "./onboarding";

const MAX_CONTEXT = 60_000; // karakter materi yang dikirim ke AI sekaligus

const SYSTEM_BASE =
  "Kamu adalah asisten belajar mahasiswa.app untuk mahasiswa Indonesia. Selalu gunakan Bahasa Indonesia yang jelas, akurat, dan mudah dipahami. Jangan mengarang fakta yang tidak ada di materi.";

/** Profil & preferensi belajar pengguna untuk dipersonalisasi di system prompt. */
export async function userProfilePrompt(userId: string) {
  const u = await User.findById(userId).select("name university preferences onboarded").lean();
  return u?.onboarded ? preferencesPrompt(u.name, u.preferences, { university: u.university }) : "";
}

/** Teks materi yang muat di konteks AI: teks penuh bila pendek, jika tidak ringkasan + sampel potongan merata. */
export async function materialContext(materialId: string, maxChars = MAX_CONTEXT) {
  const m = await Material.findById(materialId).select("text summary title").lean();
  if (!m) throw new Error("Materi tidak ditemukan");
  if (m.text.length <= maxChars) return { title: m.title, text: m.text };
  const chunks = await Chunk.find({ materialId }).sort({ index: 1 }).lean();
  const budget = maxChars - m.summary.length;
  const per = chunks[0]?.text?.length || 1500;
  const take = Math.max(1, Math.floor(budget / per));
  const step = Math.max(1, chunks.length / take);
  const sampled: string[] = [];
  for (let i = 0; i < chunks.length && sampled.length < take; i += step) sampled.push(chunks[Math.floor(i)].text ?? "");
  return { title: m.title, text: `RINGKASAN:\n${m.summary}\n\nCUPLIKAN MATERI:\n${sampled.join("\n---\n")}` };
}

async function summarizeLong(title: string, text: string) {
  // Map-reduce: ringkas per segmen, lalu gabungkan.
  // Materi sangat panjang (buku): ambil maks. 12 segmen merata agar tetap cepat & hemat.
  const all = chunkText(text, 40_000, 0);
  const step = Math.max(1, all.length / 12);
  const segments = all.length <= 12 ? all : Array.from({ length: 12 }, (_, i) => all[Math.floor(i * step)]);
  const partials: string[] = [];
  for (const [i, seg] of segments.entries()) {
    partials.push(
      await chat([
        { role: "system", content: SYSTEM_BASE },
        {
          role: "user",
          content: `Buat catatan poin-poin padat (bagian ${i + 1}/${segments.length}) dari materi "${title}". Pertahankan definisi, rumus, angka penting.\n\n${seg}`,
        },
      ], { tier: "deep" }),
    );
  }
  return partials.join("\n\n");
}

const SummarySchema = z.object({
  summary: z.string().min(20),
  keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
});

/** Dijalankan setelah upload: chunk, ringkas, simpan istilah kunci. */
export async function processMaterial(materialId: string) {
  await connectDB();
  const m = await Material.findById(materialId);
  if (!m) return;
  try {
    const chunks = chunkText(m.text);
    await Chunk.deleteMany({ materialId });
    await Chunk.insertMany(chunks.map((text, index) => ({ materialId, index, text })));

    const source = m.text.length > MAX_CONTEXT ? await summarizeLong(m.title, m.text) : m.text;
    const profile = await userProfilePrompt(String(m.userId));
    const result = await chatJSON(SummarySchema, [
      { role: "system", content: SYSTEM_BASE + profile },
      {
        role: "user",
        content: `Buat ringkasan belajar dari materi berjudul "${m.title}".

Format JSON:
{
  "summary": "ringkasan dalam Markdown: mulai dengan 1 paragraf gambaran umum, lalu heading ## per topik utama berisi poin-poin penting, contoh, dan rumus (jika ada). Akhiri dengan ## Kesimpulan.",
  "keyTerms": [{"term": "istilah", "definition": "definisi singkat"}]  // 8-20 istilah penting
}

MATERI:
${source}`,
      },
    ], { tier: "deep" });
    m.summary = result.summary;
    m.keyTerms = result.keyTerms as typeof m.keyTerms;
    m.status = "ready";
    m.error = undefined;
    await m.save();
  } catch (err) {
    console.error("processMaterial", err);
    m.status = "error";
    m.error = err instanceof Error ? err.message : String(err);
    await m.save();
  }
}

const QuizSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
      }),
    )
    .min(1),
});

export async function generateQuiz(materialId: string, count: number, difficulty: string) {
  const ctx = await materialContext(materialId);
  const { questions } = await chatJSON(QuizSchema, [
    { role: "system", content: SYSTEM_BASE },
    {
      role: "user",
      content: `Buat ${count} soal pilihan ganda tingkat kesulitan "${difficulty}" dari materi "${ctx.title}".
Aturan: tiap soal punya tepat 4 opsi (tanpa awalan A/B/C/D), satu jawaban benar, posisi jawaban benar bervariasi, pengecoh masuk akal, dan pembahasan singkat yang menjelaskan mengapa jawaban benar. Soal menguji pemahaman, bukan sekadar hafalan kata.

Format JSON: {"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]}

MATERI:
${ctx.text}`,
    },
  ]);
  // AI cenderung menaruh jawaban benar berpola (A,B,C,D,…) — acak urutan opsi.
  return questions.slice(0, count).map((q) => {
    const order = [0, 1, 2, 3];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return { ...q, options: order.map((i) => q.options[i]), answerIndex: order.indexOf(q.answerIndex) };
  });
}

const FlashcardSchema = z.object({
  cards: z.array(z.object({ front: z.string(), back: z.string() })).min(1),
});

export async function generateFlashcards(materialId: string, count: number) {
  const ctx = await materialContext(materialId);
  const { cards } = await chatJSON(FlashcardSchema, [
    { role: "system", content: SYSTEM_BASE },
    {
      role: "user",
      content: `Buat ${count} flashcard dari materi "${ctx.title}". Sisi depan: istilah, pertanyaan singkat, atau rumus yang harus diingat. Sisi belakang: jawaban/definisi padat (maks 2 kalimat).

Format JSON: {"cards":[{"front":"...","back":"..."}]}

MATERI:
${ctx.text}`,
    },
  ]);
  return cards.slice(0, count);
}

const PredictionSchema = z.object({
  items: z
    .array(
      z.object({
        question: z.string(),
        type: z.string(),
        answer: z.string(),
        reason: z.string(),
      }),
    )
    .min(1),
});

export async function generatePredictions(materialId: string, userId: string) {
  const ctx = await materialContext(materialId);
  const profile = await userProfilePrompt(userId);
  const { items } = await chatJSON(PredictionSchema, [
    { role: "system", content: SYSTEM_BASE + profile },
    {
      role: "user",
      content: `Kamu dosen yang menyusun ujian (UTS/UAS) dari materi "${ctx.title}". Prediksi 8 soal esai/uraian yang paling mungkin keluar, campuran konsep, analisis, dan penerapan/hitungan (jika relevan).

Format JSON: {"items":[{"question":"...","type":"konsep|analisis|penerapan|hitungan","answer":"kunci jawaban lengkap dalam Markdown","reason":"alasan singkat soal ini mungkin keluar"}]}

MATERI:
${ctx.text}`,
    },
  ], { tier: "deep" });
  return items;
}

/** Ambil potongan materi paling relevan untuk pertanyaan (MongoDB text search), fallback ke awal materi. */
export async function retrieveChunks(materialId: string, query: string, limit = 6) {
  let found = await Chunk.find(
    { materialId, $text: { $search: query } },
    { score: { $meta: "textScore" } },
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(limit)
    .lean();
  if (found.length === 0) found = await Chunk.find({ materialId }).sort({ index: 1 }).limit(3).lean();
  return found.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((c) => c.text ?? "");
}

export async function tutorMessages(
  materialId: string | undefined,
  history: { role: "user" | "assistant"; content: string }[],
  profile = "",
): Promise<ChatMessage[]> {
  const last = history[history.length - 1]?.content ?? "";
  let context = "";
  if (materialId) {
    const m = await Material.findById(materialId).select("title summary text").lean();
    if (m) {
      const text = m.text.length <= 30_000 ? m.text : (await retrieveChunks(materialId, last)).join("\n---\n");
      context = `\n\nMateri yang sedang dipelajari: "${m.title}"\nRINGKASAN:\n${m.summary.slice(0, 6000)}\n\nISI MATERI (relevan):\n${text}`;
    }
  }
  return [
    {
      role: "system",
      content: `${SYSTEM_BASE}
Kamu adalah AI Tutor yang sabar. Jelaskan konsep bertahap, pakai analogi dan contoh, dan gunakan Markdown (heading kecil, poin, **tebal**, tabel bila perlu, rumus dalam blok kode). Jika pertanyaan di luar materi, tetap bantu namun beri tahu bahwa itu di luar materi. Akhiri penjelasan panjang dengan satu pertanyaan cek pemahaman singkat.${profile}${context}`,
    },
    ...history.slice(-20),
  ];
}

export function tugasSystemPrompt(problem: string, mode: string, profile = "") {
  const modes: Record<string, string> = {
    pemandu:
      "Mode PEMANDU: jangan langsung memberi jawaban akhir. Identifikasi konsep yang dibutuhkan, pecah soal jadi langkah-langkah, beri petunjuk per langkah, dan ajak mahasiswa mencoba. Jika mahasiswa sudah mencoba dan masih buntu, beri petunjuk yang lebih spesifik. Berikan jawaban lengkap hanya jika mahasiswa memintanya secara eksplisit setelah mencoba.",
    penjelasan:
      "Mode PENJELASAN LENGKAP: jelaskan penyelesaian langkah demi langkah dengan alasan di tiap langkah, sehingga mahasiswa memahami cara berpikirnya, lalu beri ringkasan konsep kunci dan satu soal latihan serupa.",
    periksa:
      "Mode PERIKSA JAWABAN: mahasiswa akan mengirim jawabannya. Nilai kebenarannya, tunjukkan bagian yang benar dan yang keliru beserta alasannya, beri saran perbaikan, dan perkiraan nilai (0-100).",
  };
  return `${SYSTEM_BASE}
Kamu membantu mahasiswa mengerjakan tugas secara jujur dan mendidik — tujuannya mahasiswa paham, bukan sekadar menyalin. Gunakan Markdown.
${modes[mode] ?? modes.pemandu}${profile}

SOAL/TUGAS:
${problem}`;
}

const SlidesSchema = z.object({
  title: z.string(),
  slides: z
    .array(
      z.object({
        title: z.string(),
        bullets: z.array(z.string()).default([]),
        notes: z.string().default(""),
      }),
    )
    .min(2),
});

export async function generateSlides(opts: { topic: string; materialId?: string; count: number; audience: string }) {
  const ctx = opts.materialId ? await materialContext(opts.materialId, 40_000) : null;
  return chatJSON(SlidesSchema, [
    { role: "system", content: SYSTEM_BASE },
    {
      role: "user",
      content: `Buat presentasi ${opts.count} slide tentang "${opts.topic}" untuk audiens: ${opts.audience}.
Struktur: slide judul, agenda, isi (satu ide per slide), studi kasus/contoh, kesimpulan, dan slide "Terima kasih / Tanya jawab".
Tiap slide 3-5 poin singkat (maks 15 kata per poin) dan catatan pembicara 2-4 kalimat yang bisa dibacakan presenter.

Format JSON: {"title":"judul presentasi","slides":[{"title":"...","bullets":["..."],"notes":"..."}]}
${ctx ? `\nGunakan materi berikut sebagai sumber utama:\n${ctx.text}` : ""}`,
    },
  ], { temperature: 0.5, tier: "deep" });
}

export async function aiAnswerPost(title: string, body: string) {
  return chat([
    {
      role: "system",
      content: `${SYSTEM_BASE} Kamu menjawab pertanyaan di forum komunitas mahasiswa. Jawab dengan jelas, terstruktur (Markdown), sertakan penjelasan konsep dan contoh. Bila pertanyaan ambigu, jelaskan asumsi yang kamu pakai.`,
    },
    { role: "user", content: `Judul: ${title}\n\n${body}` },
  ]);
}
