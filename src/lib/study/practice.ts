import "server-only";
import { z } from "zod";
import { chatJSON } from "../ai";
import { Material } from "@/models/Material";
import { splitChapters } from "../chapters";
import type { QuizType } from "../quiz";
import { shuffle } from "../utils";
import { userProfilePrompt } from "./profile";
import { PERSONAL_JSON, SYSTEM_BASE, matchTopic, materialContext } from "./shared";

const QuizPgSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
        chapter: z.coerce.number().optional(),
      }),
    )
    .min(1),
});
const QuizBsSchema = z.object({
  questions: z.array(z.object({ statement: z.string(), isTrue: z.boolean(), explanation: z.string(), chapter: z.coerce.number().optional() })).min(1),
});
const QuizBlankSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
        accepted: z.array(z.string()).default([]),
        explanation: z.string(),
        chapter: z.coerce.number().optional(),
      }),
    )
    .min(1),
});

export type QuizQuestion = { question: string; options: string[]; answerIndex: number; answer?: string; accepted?: string[]; chapter?: number; explanation: string };

/**
 * Soal kuis dari catatan bab yang dipilih (bukan file mentah, supaya sama dengan yang dibaca mahasiswa).
 * Jenis: pilihan ganda (4 opsi), benar/salah, atau isi titik-titik. Lewat Groq/Qwen dengan penalaran (cadangan model kedua).
 */
export async function generateQuiz(
  materialId: string,
  o: { count: number; difficulty: string; type: QuizType; chapters: number[] },
  userId?: string,
): Promise<QuizQuestion[]> {
  const m = await Material.findById(materialId).select("title summary").lean();
  const all = splitChapters(m?.summary ?? "").chapters;
  const picked = (o.chapters.length ? o.chapters : all.map((_, i) => i)).filter((i) => all[i]);
  const per = Math.floor(40_000 / Math.max(picked.length, 1));
  const notes = picked.length
    ? picked.map((i) => `## Bab ${i + 1}: ${all[i].title}\n${all[i].body.slice(0, per)}`).join("\n\n")
    : (await materialContext(materialId)).text;
  const profile = userId ? await userProfilePrompt(userId) : "";
  const system = { role: "system" as const, content: SYSTEM_BASE + PERSONAL_JSON + profile };
  const base = `dari catatan bab materi "${m?.title ?? ""}" di bawah, tingkat kesulitan "${o.difficulty}". Sebarkan soal ke semua bab yang diberikan dan isi "chapter" dengan NOMOR bab asal soal (angka setelah "Bab"). Soal menguji pemahaman (makna, sebab-akibat, penerapan), bukan sekadar hafalan kata. Semua jawaban harus bisa dipastikan dari catatan; periksa ulang kunci sebelum menulis JSON. Semua rumus, notasi, dan simbol matematika/logika/himpunan (mis. $A \\cap B$, $\\{1, 2, 3\\}$, $\\emptyset$, $\\frac{x}{y}$) WAJIB LaTeX di dalam $...$ di soal, opsi, dan pembahasan; jangan menulis perintah LaTeX tanpa $ dan jangan memakai simbol Unicode (∩, ∪, ∅, ∈) untuk notasi. Karena ini JSON, tiap backslash LaTeX ditulis ganda (\\\\cap, \\\\frac). Kode program, tag HTML/XML, atribut, nama berkas, dan perintah BUKAN rumus: tulis dalam backtick (mis. \`<head>\`, \`target="_blank"\`), jangan di dalam $...$ dan jangan diberi backslash.`;
  const tail = `\n\nCATATAN BAB:\n${notes}`;
  const toIndex = (c?: number) => (typeof c === "number" && Number.isInteger(c) && all[c - 1] ? c - 1 : undefined);
  const opts = { think: true, fast: true, feature: "buat-kuis" };

  if (o.type === "bs") {
    const { questions } = await chatJSON(
      QuizBsSchema,
      [
        system,
        {
          role: "user",
          content: `Buat ${o.count} pernyataan BENAR/SALAH ${base}
Aturan: kira-kira separuh benar dan separuh salah (acak urutannya); pernyataan salah harus jelas keliru menurut catatan (bukan jebakan ejaan atau kata "selalu/tidak pernah" yang ambigu); "explanation" menjelaskan kenapa benar/salah dan, bila salah, apa yang benar.

Format JSON: {"questions":[{"statement":"...","isTrue":true,"explanation":"...","chapter":1}]}${tail}`,
        },
      ],
      opts,
    );
    return questions.slice(0, o.count).map((q) => ({
      question: q.statement,
      options: ["Benar", "Salah"],
      answerIndex: q.isTrue ? 0 : 1,
      explanation: q.explanation,
      chapter: toIndex(q.chapter),
    }));
  }

  if (o.type === "isian") {
    const { questions } = await chatJSON(
      QuizBlankSchema,
      [
        system,
        {
          role: "user",
          content: `Buat ${o.count} soal ISI TITIK-TITIK ${base}
Aturan: tiap soal satu kalimat utuh dari konsep penting dengan tepat satu bagian kosong yang ditulis "____"; jawaban 1–3 kata yang pasti (istilah, nama, angka; bukan rumus/LaTeX karena diketik mahasiswa) dan hanya satu jawaban benar; "accepted" berisi variasi yang juga benar (singkatan, sinonim, ejaan lain) bila ada; "explanation" menjelaskan maknanya.

Format JSON: {"questions":[{"question":"... ____ ...","answer":"...","accepted":["..."],"explanation":"...","chapter":1}]}${tail}`,
        },
      ],
      opts,
    );
    return questions
      .filter((q) => q.question.includes("_") && q.answer.trim())
      .slice(0, o.count)
      .map((q) => ({
        question: q.question.replace(/_{2,}/g, "____"),
        options: [],
        answerIndex: -1,
        answer: q.answer.trim(),
        accepted: q.accepted.map((x) => x.trim()).filter(Boolean).slice(0, 6),
        explanation: q.explanation,
        chapter: toIndex(q.chapter),
      }));
  }

  const { questions } = await chatJSON(
    QuizPgSchema,
    [
      system,
      {
        role: "user",
        content: `Buat ${o.count} soal PILIHAN GANDA ${base}
Aturan: tiap soal tepat 4 opsi (tanpa awalan A/B/C/D), satu jawaban benar, pengecoh masuk akal tetapi jelas salah bagi yang paham, "answerIndex" menunjuk opsi yang benar, dan pembahasan singkat yang menjelaskan mengapa jawaban itu benar.

Format JSON: {"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"...","chapter":1}]}${tail}`,
      },
    ],
    opts,
  );
  // AI cenderung menaruh jawaban benar berpola (A,B,C,D,…) — acak urutan opsi.
  return questions.slice(0, o.count).map((q) => {
    const order = shuffle([0, 1, 2, 3]);
    return { question: q.question, explanation: q.explanation, chapter: toIndex(q.chapter), options: order.map((i) => q.options[i]), answerIndex: order.indexOf(q.answerIndex) };
  });
}

const FlashcardSchema = z.object({
  cards: z.array(z.object({ front: z.string(), back: z.string(), topic: z.string().optional() })).min(1),
});

export async function generateFlashcards(materialId: string, count: number, userId?: string) {
  const ctx = await materialContext(materialId);
  const profile = userId ? await userProfilePrompt(userId) : "";
  const m = await Material.findById(materialId).select("summary").lean();
  const chapters = splitChapters(m?.summary ?? "").chapters.map((c) => c.title);
  const topics = chapters.length
    ? `\n\nSebarkan kartu ke semua bab berikut dan tulis judul babnya persis di "topic":\n${chapters.map((t, i) => `${i + 1}. ${t}`).join("\n")}`
    : "";
  const { cards } = await chatJSON(FlashcardSchema, [
    { role: "system", content: SYSTEM_BASE + PERSONAL_JSON + profile },
    {
      role: "user",
      content: `Buat ${count} flashcard dari materi "${ctx.title}" untuk latihan MENGINGAT SAMBIL PAHAM, bukan hafalan kata per kata.
Sisi depan selalu berupa pertanyaan singkat (maks ±12 kata). Campur jenisnya:
- ±40% "kenapa/bagaimana" (alasan, sebab-akibat, cara kerja),
- ±30% "apa bedanya X dan Y" atau "contoh nyata dari X" (membedakan & menerapkan),
- ±30% arti istilah penting atau rumus (sebut kapan dipakai).
Sisi belakang: jawaban padat maks 2 kalimat; untuk istilah/rumus sertakan alasan atau contoh singkat, bukan definisi hafalan saja.${topics}

Format JSON: {"cards":[{"front":"...","back":"...","topic":"judul bab"}]}

MATERI:
${ctx.text}`,
    },
  ],
  { feature: "buat-flashcard" },
  );
  return cards.slice(0, count).map((c) => ({ front: c.front, back: c.back, topic: matchTopic(c.topic, chapters) }));
}
