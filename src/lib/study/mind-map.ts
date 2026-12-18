import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { chatJSON } from "../ai";
import { Material } from "@/models/Material";
import { MindMap } from "@/models/MindMap";
import { cleanTree, type MindNode } from "../mindmap";
import { leadText, splitChapters, type Chapter } from "../chapters";
import { userProfilePrompt } from "./profile";
import { PERSONAL_JSON, SYSTEM_BASE, noteSettingsOf } from "./shared";

const MindLeaf = z.object({ label: z.string(), note: z.string().optional() });
const MindMapSchema = z.object({
  children: z
    .array(MindLeaf.extend({ children: z.array(MindLeaf.extend({ children: z.array(MindLeaf).optional() })).optional() }))
    .min(1),
});

/** Sidik jari bab (judul + isi): beda dengan yang tersimpan = catatan sudah diubah, peta perlu diperbarui. */
export function chapterHash(c: Chapter) {
  return createHash("sha1").update(`${c.title}\n${c.body}`).digest("hex");
}

// Peta yang sedang dibuat, supaya dua permintaan untuk bab yang sama tidak memanggil AI dua kali.
const mindMapJobs = new Map<string, Promise<MindNode>>();

/**
 * Mind map satu bab dari catatannya (bukan dari file sumber, supaya sama dengan yang dibaca & sudah diedit pengguna).
 * Tersimpan per bab; dibuat ulang bila `force` atau isi bab sudah berubah. `null` = materi/bab tidak ada.
 */
export async function chapterMindMap(materialId: string, userId: string, index: number, force = false): Promise<MindNode | null> {
  const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("title summary").lean();
  const chapters = splitChapters(m?.summary ?? "").chapters;
  const c = chapters[index];
  if (!m || !c) return null;
  const hash = chapterHash(c);
  if (!force) {
    const saved = await MindMap.findOne({ materialId, userId, chapter: index, hash }).select("tree").lean();
    if (saved) return saved.tree as MindNode;
  }
  const key = `${materialId}:${index}:${hash}`;
  let job = mindMapJobs.get(key);
  if (!job) {
    job = (async () => {
      const profile = (await userProfilePrompt(userId)) + (await noteSettingsOf(materialId)).prompt;
      const { children } = await chatJSON(
        MindMapSchema,
        [
          { role: "system", content: SYSTEM_BASE + PERSONAL_JSON + profile },
          {
            role: "user",
            content: `Susun MIND MAP (peta konsep) dari catatan bab berikut, supaya mahasiswa bisa melihat struktur bab dalam sekali pandang dan mudah mengingatnya.

Materi: "${m.title}"
Bab ${index + 1} dari ${chapters.length}: "${c.title}" (ini simpul pusat; jangan diulang sebagai cabang)

Aturan:
- 3–6 cabang utama berisi gagasan besar bab, diurutkan sesuai alur belajar (mis. pengertian → unsur/jenis → proses/cara kerja → contoh/penerapan → dampak/kesimpulan; sesuaikan dengan isinya).
- Tiap cabang punya 2–5 anak. Anak boleh punya 1–4 cucu hanya bila memang ada rincian penting (jenis, langkah, ciri, tokoh, rumus, contoh).
- "label": frasa kunci 1–5 kata (maks. 40 karakter), bukan kalimat, dan jangan mengulang kata induknya. Tanpa Markdown, emoji, atau LaTeX; rumus di label ditulis teks biasa (mis. "F = m × a").
- "note": 1–2 kalimat pendek (maks. 30 kata) dengan bahasa sederhana: maknanya + contoh konkret atau kaitannya dengan simpul lain bila membantu mengingat. Jangan sekadar mengulang label. Rumus di note boleh LaTeX $...$.
- Semua isi harus berasal dari catatan bab di bawah; jangan menambah konsep, angka, tahun, atau tokoh yang tidak ada. Abaikan bagian "Cek pemahaman".
- Tulis label dan note dalam bahasa yang sama dengan catatan bab.

Format JSON: {"children":[{"label":"...","note":"...","children":[{"label":"...","note":"...","children":[{"label":"...","note":"..."}]}]}]}

CATATAN BAB:
${c.body.slice(0, 24_000)}`,
          },
        ],
        // Groq/Qwen (dengan penalaran) supaya peta cepat muncul; model kedua jadi cadangan
        { temperature: 0.3, maxTokens: 3000, fast: true, feature: "mindmap" },
      );
      const tree = cleanTree({ label: c.title, note: leadText(c.body, 220), children });
      await MindMap.updateOne(
        { materialId, userId, chapter: index },
        { $set: { hash, tree } },
        { upsert: true },
      );
      return tree;
    })().finally(() => mindMapJobs.delete(key));
    mindMapJobs.set(key, job);
  }
  return job;
}
