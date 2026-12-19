import "server-only";
import { createHash } from "node:crypto";
import { Types } from "mongoose";
import { chat } from "../ai";
import { Material } from "@/models/Material";
import { splitChapters } from "../chapters";
import { userProfilePrompt } from "./profile";
import { SYSTEM_BASE, cleanMarkdown, noteSettingsOf } from "./shared";

/** Sidik jari isi catatan (Ringkasan Kilat usang bila catatan berubah). */
export const summaryHash = (summary: string) => createHash("sha1").update(summary).digest("hex");

/**
 * Ringkasan Kilat untuk malam sebelum ujian: per bab poin inti, rumus, istilah, dan jebakan, disusun dari catatan bab
 * (Groq/Qwen dengan penalaran, cadangan model kedua). Disimpan di `Material.cheatSheet`; dibuat ulang bila catatan berubah atau `force`.
 */
export async function cheatSheet(materialId: string, userId: string, force = false): Promise<string | null> {
  const raw = await Material.collection.findOne(
    { _id: new Types.ObjectId(materialId), userId: new Types.ObjectId(userId), status: "ready" },
    { projection: { title: 1, summary: 1, cheatSheet: 1 } },
  );
  if (!raw) return null;
  const summary = String(raw.summary ?? "");
  const hash = summaryHash(summary);
  const saved = raw.cheatSheet as { hash?: string; md?: string } | undefined;
  if (!force && saved?.md && saved.hash === hash) return saved.md;
  const chapters = splitChapters(summary).chapters;
  const per = Math.floor(40_000 / Math.max(chapters.length, 1));
  const notes = chapters.map((c, i) => `## Bab ${i + 1}: ${c.title}\n${c.body.slice(0, per)}`).join("\n\n");
  const profile = (await userProfilePrompt(userId)) + (await noteSettingsOf(materialId)).prompt;
  const out = await chat(
    [
      { role: "system", content: `${SYSTEM_BASE} Kamu menyusun lembar ringkas untuk dibaca mahasiswa malam sebelum ujian: padat, jelas, dan akurat.${profile}` },
      {
        role: "user",
        content: `Buat RINGKASAN KILAT materi "${raw.title}" dari catatan bab di bawah, dalam Markdown.

Format untuk SETIAP bab (urut):
### Bab N: judul bab
- 3–5 poin inti, masing-masing kalimat lengkap yang singkat (inti pemahaman, bukan daftar kata).
- **Rumus:** rumus penting dalam LaTeX $...$ beserta arti simbolnya (hanya bila ada).
- **Istilah:** 2–4 istilah beserta arti singkatnya (hanya yang penting).
- **⚠️ Jebakan:** 1 hal yang sering keliru atau tertukar (hanya bila ada).

Akhiri dengan "### Cek cepat sebelum ujian": 5 pertanyaan singkat yang menguji pemahaman (tanpa jawaban).

Aturan: hanya dari catatan; jangan mengarang fakta, angka, tahun, atau rumus. Tanpa sapaan dan kalimat pembuka. Gunakan bahasa yang sama dengan catatan.

CATATAN BAB:
${notes}`,
      },
    ],
    { temperature: 0.3, maxTokens: 7000, fast: true, feature: "ringkasan-kilat" },
  );
  const md = cleanMarkdown(out);
  await Material.collection.updateOne({ _id: raw._id }, { $set: { cheatSheet: { hash, md, at: new Date() } } });
  return md;
}
