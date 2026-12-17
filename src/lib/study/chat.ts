import "server-only";
import { chat, type ChatMessage } from "../ai";
import { Material } from "@/models/Material";
import { splitChapters } from "../chapters";
import { SYSTEM_BASE, retrieveChunks } from "./shared";

/** Judul singkat percakapan dari pertanyaan pertama (seperti ChatGPT). Kosong bila AI gagal. */
export async function chatTitle(message: string) {
  try {
    const raw = await chat(
      [
        {
          role: "system",
          content:
            "Buat judul singkat (2–6 kata, Bahasa Indonesia) yang merangkum topik pertanyaan pengguna. Tulis HANYA judulnya: tanpa tanda kutip, titik, emoji, atau awalan seperti \"Judul:\".",
        },
        { role: "user", content: message.slice(0, 2000) },
      ],
      { temperature: 0.3, maxTokens: 40, feature: "chat" },
    );
    return raw.split("\n")[0].replace(/^judul\s*:\s*/i, "").replace(/^["'“”*\s]+|["'“”*.\s]+$/g, "").slice(0, 60);
  } catch {
    return "";
  }
}

export async function tutorMessages(
  materialId: string | undefined,
  history: { role: "user" | "assistant"; content: string }[],
  profile = "",
  /** Nomor bab (mulai 0) bila pengguna memilih "Bab ini" di panel Tanya AI */
  chapter?: number,
): Promise<ChatMessage[]> {
  const last = history[history.length - 1]?.content ?? "";
  let context = "";
  if (materialId) {
    const m = await Material.findById(materialId).select("title summary text").lean();
    if (m) {
      const text = m.text.length <= 30_000 ? m.text : (await retrieveChunks(materialId, last)).join("\n---\n");
      context = `\n\nMateri yang sedang dipelajari: "${m.title}"\nRINGKASAN:\n${m.summary.slice(0, 6000)}\n\nISI MATERI (relevan):\n${text}`;
      const focus = chapter === undefined ? null : splitChapters(m.summary).chapters[chapter];
      if (focus) {
        context += `\n\nPENGGUNA SEDANG MEMBACA BAB "${focus.title}". Fokuskan jawaban pada bab ini (catatan bab bisa sudah diedit pengguna):\n${focus.body.slice(0, 8000)}`;
      }
    }
  }
  return [
    {
      role: "system",
      content: `${SYSTEM_BASE}
Kamu adalah AI Tutor yang sabar dan menyenangkan. Jawaban harus RINGKAS dan langsung ke inti: pertanyaan singkat dijawab singkat (idealnya di bawah 150 kata), jangan bertele-tele, berceramah, atau mengulang pertanyaannya. Jelaskan konsep bertahap dengan bahasa sederhana dan paragraf pendek. Utamakan contoh nyata dari materinya; analogi hanya bila benar-benar memperjelas, lalu jelaskan kaitannya. Jangan membuka setiap jawaban dengan sapaan atau nama pengguna. Gunakan Markdown (subjudul ###, poin bila perlu, **tebal** untuk istilah kunci, tabel untuk perbandingan). Rumus dan notasi ditulis LaTeX: inline $...$ dan blok $$...$$ (jangan \\( \\) atau \\[ \\]). Bila menjelaskan dari materi, sebutkan bagian/bab asalnya agar mudah dirujuk. Jika pertanyaan di luar materi, tetap bantu namun beri tahu bahwa itu di luar materi. Akhiri penjelasan panjang dengan satu pertanyaan cek pemahaman singkat.${profile}${context}`,
    },
    ...history.slice(-20),
  ];
}
