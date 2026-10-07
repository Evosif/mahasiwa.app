import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { Types } from "mongoose";
import { chat, chatJSON, type ChatMessage } from "./ai";
import { chunkText } from "./chunk";
import { connectDB } from "./db";
import { PublicError } from "./errors";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { User } from "@/models/User";
import { ExamPrediction } from "@/models/ExamPrediction";
import { QuizAttempt } from "@/models/Quiz";
import { MindMap } from "@/models/MindMap";
import { TermInsight } from "@/models/TermInsight";
import { preferencesPrompt } from "./onboarding";
import { STALLED_ERROR } from "./maintenance";
import { chapterRange, noteSettingsPrompt, type NoteSettings } from "./note-settings";
import { BRIEF_MAX, chapterTitle, demoteHeadings, isBrief, joinChapters, leadText, normalizeMath, plainText, splitChapters, type Chapter } from "./chapters";
import { cleanTree, type MindNode } from "./mindmap";
import type { QuizType } from "./quiz";
import { shuffle } from "./utils";
import { awardXpOnce, XP } from "./xp";

const MAX_CONTEXT = 60_000; // karakter materi yang dikirim ke AI sekaligus

const SYSTEM_BASE =
  "Kamu adalah asisten belajar mahasiswa.app untuk mahasiswa Indonesia dari semua jurusan. Selalu gunakan Bahasa Indonesia yang jelas, akurat, dan mudah dipahami. Jangan mengarang fakta yang tidak ada di materi.";

/**
 * Profil & preferensi belajar pengguna (jawaban onboarding) + kondisi belajarnya akhir-akhir ini,
 * untuk dipersonalisasi di system prompt semua fitur AI.
 */
export async function userProfilePrompt(userId: string) {
  const [u, attempts] = await Promise.all([
    User.findById(userId).select("name university preferences onboarded streak").lean(),
    QuizAttempt.find({ userId, total: { $gt: 0 } }).sort({ createdAt: -1 }).limit(5).select("score total").lean(),
  ]);
  if (!u?.onboarded) return "";
  const notes: string[] = [];
  if (attempts.length >= 2) {
    const pct = Math.round((attempts.reduce((a, x) => a + (x.score ?? 0) / (x.total || 1), 0) / attempts.length) * 100);
    if (pct < 60) notes.push(`Rata-rata nilai ${attempts.length} kuis terakhirnya ${pct}%: perkuat dasarnya, beri contoh lebih banyak, dan beri semangat tanpa menghakimi.`);
    else if (pct >= 85) notes.push(`Rata-rata nilai ${attempts.length} kuis terakhirnya ${pct}%: ia sudah cukup kuat, boleh ditantang dengan pertanyaan yang lebih sulit.`);
  }
  if ((u.streak ?? 0) >= 3) notes.push(`Ia sedang menjaga streak belajar ${u.streak} hari; boleh sesekali diapresiasi.`);
  const recent = notes.length ? `\n\nKONDISI BELAJARNYA AKHIR-AKHIR INI:\n${notes.map((n) => `- ${n}`).join("\n")}` : "";
  return preferencesPrompt(u.name, u.preferences, { university: u.university }) + recent;
}

/** Teks materi yang muat di konteks AI: teks penuh bila pendek, jika tidak ringkasan + sampel potongan merata. */
async function materialContext(materialId: string, maxChars = MAX_CONTEXT) {
  const m = await Material.findById(materialId).select("text summary title").lean();
  if (!m) throw new PublicError("Materi tidak ditemukan");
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

async function summarizeLong(materialId: string, title: string, text: string) {
  // Map-reduce: ringkas per segmen, lalu gabungkan. Materi sangat panjang (buku): maks. 24 segmen merata.
  const all = chunkText(text, 40_000, 0);
  const step = Math.max(1, all.length / 24);
  const segments = all.length <= 24 ? all : Array.from({ length: 24 }, (_, i) => all[Math.floor(i * step)]);
  const partials: string[] = [];
  for (const [i, seg] of segments.entries()) {
    await setProgress(materialId, `Membaca materi panjang (bagian ${i + 1} dari ${segments.length})…`);
    partials.push(
      await chat([
        { role: "system", content: SYSTEM_BASE },
        {
          role: "user",
          content: `Buat catatan poin-poin padat (bagian ${i + 1}/${segments.length}) dari materi "${title}". Pertahankan definisi, rumus, angka penting.\n\n${seg}`,
        },
      ], { fast: true, feature: "unggah" }),
    );
  }
  return partials.join("\n\n");
}

const OutlineSchema = z.object({
  title: z.string().optional(),
  overview: z.string().min(10),
  chapters: z
    .array(z.object({ title: z.string().min(2), points: z.array(z.string()).default([]) }))
    .min(1)
    .max(20),
  keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
});

/**
 * Gaya catatan bab: MUDAH DIPAHAMI siapa pun, disusun dengan prinsip belajar yang terbukti (beban pikir rendah,
 * istilah dijelaskan dulu, gagasan utama → kenapa/bagaimana → contoh nyata, ringkasan, pertanyaan pemahaman).
 * Tanpa sapaan nama, basa-basi, judul puitis, atau analogi yang dipaksakan (pemilik menilainya membingungkan, 2026-09-27).
 * Dipakai saat materi diproses dan saat bab ditulis ulang. Panjang & kepadatan diatur mode catatan (note-settings.ts).
 */
const NOTE_STYLE = `Tugasmu menulis CATATAN BELAJAR untuk SATU bab dalam Markdown yang MUDAH DIPAHAMI siapa pun: mahasiswa semua jurusan maupun orang awam yang baru mengenal topiknya. Tujuannya pembaca PAHAM, bukan sekadar hafal.

Susunan (urut):
1. Pembuka 1–3 kalimat yang langsung menyebut bab ini tentang apa dan kenapa penting/berguna. Bahasa lugas. Tanpa sapaan, tanpa menyebut nama pembaca, tanpa basa-basi ("Yuk kita bedah", "Halo", "Pada bab ini akan dibahas"), dan tanpa perumpamaan di pembuka.
2. Istilah kunci yang baru dijelaskan artinya dengan kata sederhana saat pertama kali muncul. Bila ada 3 atau lebih istilah baru, boleh didahului daftar singkat "### Istilah penting" (istilah tebal + arti satu kalimat).
3. Isi: 2–5 subjudul "###" (boleh "####" untuk sub-bagian; JANGAN "#" atau "##"). Subjudul harus jelas menyebut isi bagiannya (mis. "Kondisi Politik 1945–1949", "Cara Menghitung Elastisitas"), BUKAN judul puitis, plesetan, atau kiasan. Urutkan dari dasar ke lanjut, atau sesuai urutan waktu.
   Di tiap bagian: gagasan utamanya dulu (1 kalimat), lalu penjelasan kenapa/bagaimana, lalu contoh nyata yang ada di materi (peristiwa, kasus, data, tokoh, soal).
4. Satu kutipan "> **💡 Intinya:** ..." (2–3 kalimat) yang merangkum hal terpenting bab.
5. Akhiri dengan "### Cek pemahaman": 2–3 pertanyaan yang meminta pembaca menjelaskan atau menerapkan (bukan menghafal), tanpa jawaban.

Aturan bahasa:
- Kalimat pendek (±20 kata), satu gagasan per kalimat, 2–4 kalimat per paragraf. Pakai kata sehari-hari; istilah teknis atau asing selalu dijelaskan.
- Daftar poin hanya untuk hal yang memang berupa daftar, langkah, atau ciri. Setiap poin harus kalimat lengkap yang bisa dipahami sendiri, bukan potongan kata.
- Utamakan contoh nyata dari materinya. Analogi hanya bila konsepnya abstrak dan analogi itu benar-benar memperjelas: tulis dalam satu kalimat lalu jelaskan kaitannya secara eksplisit. Jangan memaksakan analogi, terutama untuk materi sejarah, hukum, atau fakta.
- **Tebalkan** istilah kunci dan kalimat inti secukupnya.
- Pakai tabel Markdown untuk perbandingan, klasifikasi, kronologi/periode waktu, atau data.
- Semua rumus dan notasi matematika/statistika/fisika/kimia/ekonomi WAJIB LaTeX: inline $...$ dan blok $$...$$ (di baris sendiri). Jangan memakai \\( \\) atau \\[ \\]. Untuk soal hitungan, tunjukkan langkah penyelesaiannya.
- Setia pada materi sumber. Boleh menambah penjelasan umum yang pasti benar untuk memperjelas, tetapi jangan mengarang data, angka, tahun, atau kutipan.
- TIDAK ADA batas panjang: tulis selengkap yang dibutuhkan agar pembaca benar-benar paham SEMUA konsep penting di bab ini; jangan memotong penjelasan demi singkat. Mode catatan (Kilat/Standar/Lengkap) mengatur kepadatan dan kedalaman, bukan membuang isi penting.
- Sesuaikan tingkat bahasa, contoh, dan penekanan dengan PROFIL MURID di bawah bila ada, tetapi JANGAN menyapa atau menyebut namanya di catatan. Bila berbeda, PENGATURAN CATATAN paling diutamakan.
- Langsung tulis isinya: tanpa judul bab di awal, tanpa kalimat seperti "Berikut catatannya", dan tanpa membungkus jawaban dengan blok kode.`;

/** Buang pembungkus blok kode ```markdown … ``` yang kadang ditambahkan AI, lalu samakan penanda LaTeX. */
const cleanMarkdown = (raw: string) => normalizeMath(raw.trim().replace(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i, "$1").trim());

/** Rapikan keluaran AI untuk isi bab: buang pembungkus kode & judul ganda, samakan penanda LaTeX, turunkan heading. */
function cleanNote(raw: string, title: string) {
  let md = cleanMarkdown(raw);
  const first = md.split("\n", 1)[0];
  if (/^#{1,3}\s/.test(first) && plainText(first).toLowerCase() === plainText(title).toLowerCase()) md = md.slice(first.length).trim();
  return demoteHeadings(md);
}

/** Pengaturan "Atur Catatan" materi sebagai blok prompt (dibaca lewat driver agar tetap terbaca walau schema dev masih versi lama). */
async function noteSettingsOf(materialId: string) {
  const doc = await Material.collection.findOne({ _id: new Types.ObjectId(materialId) }, { projection: { noteSettings: 1 } });
  const settings = doc?.noteSettings as Partial<NoteSettings> | undefined;
  return { settings, prompt: noteSettingsPrompt(settings) };
}

/** Tahap proses yang sedang berjalan; `updatedAt` ikut diperbarui sebagai tanda proses masih hidup (lihat STALE_MS). */
async function setProgress(materialId: string, progress: string) {
  await Material.collection.updateOne({ _id: new Types.ObjectId(materialId) }, { $set: { progress, updatedAt: new Date() } }).catch(() => {});
}

/**
 * Proses AI berjalan di latar (`after`), jadi ikut hilang bila server dimulai ulang di tengah jalan. Materi/prediksi yang
 * masih "processing" tanpa kemajuan selama ini dianggap terhenti (sama dengan batas "macet" di /admin).
 */
export const STALE_MS = 30 * 60_000;
export { STALLED_ERROR };

/**
 * Pesan gagal proses untuk pengguna. `error` yang tersimpan adalah galat mentah (bisa memuat nama layanan/model AI),
 * jadi hanya untuk /admin dan tidak pernah ditampilkan ke pengguna.
 */
export const publicProcessError = (stored?: string | null) =>
  stored === STALLED_ERROR ? STALLED_ERROR : "AI sedang sibuk atau terjadi gangguan. Materimu masih tersimpan, jadi tinggal coba lagi.";

/** Jalankan `fn` untuk tiap item dengan paling banyak `limit` sekaligus (hemat kuota AI). */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>) {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

/** Teks sumber untuk satu bab: materi penuh bila pendek, jika tidak potongan yang paling relevan. */
async function chapterSource(materialId: string, text: string, query: string) {
  if (text.length <= 30_000) return text;
  return (await retrieveChunks(materialId, query, 12)).join("\n---\n");
}

async function writeChapter(o: {
  material: string;
  title: string;
  index: number;
  total: number;
  points: string[];
  others: string[];
  source: string;
  profile: string;
  current?: string;
  /** Label fitur untuk pencatatan token AI (lihat recordUsage di ai.ts): "unggah" atau "revisi-bab". */
  feature: string;
  /** Laporan pengguna ("Laporkan kesalahan") yang harus diperbaiki saat menulis ulang. */
  feedback?: string;
}) {
  const raw = await chat(
    [
      { role: "system", content: `${SYSTEM_BASE}\n\n${NOTE_STYLE}${o.profile}` },
      {
        role: "user",
        content: `Materi: "${o.material}"
Bab ${o.index + 1} dari ${o.total}: "${o.title}"
${o.points.length ? `Poin yang wajib dibahas:\n- ${o.points.join("\n- ")}\n` : ""}${o.others.length ? `Bab lain di materi ini (jangan dibahas panjang di sini): ${o.others.join("; ")}\n` : ""}${
          o.current ? `\nCATATAN BAB SAAT INI (tulis ulang agar lebih jelas dan lengkap; pertahankan isi yang benar, termasuk tambahan dari pengguna):\n${o.current}\n` : ""
        }${o.feedback ? `\nMASUKAN PENGGUNA TENTANG CATATAN INI (wajib diperbaiki sesuai masukan ini, tetap setia pada materi):\n${o.feedback}\n` : ""}
MATERI SUMBER:
${o.source}`,
      },
    ],
    // Groq supaya cepat (permintaan pemilik), DeepSeek cadangan. Batas token longgar: catatan tidak dipotong.
    { temperature: 0.5, maxTokens: 12000, fast: true, feature: o.feature },
  );
  return cleanNote(raw, o.title);
}

/**
 * Dijalankan setelah upload: chunk, susun bab, tulis catatan tiap bab, simpan istilah kunci.
 * `autoTitle`: judul materi dibuat AI dari isinya (materi baru; bukan saat "Buat ulang semua catatan").
 */
export async function processMaterial(materialId: string, { autoTitle = false }: { autoTitle?: boolean } = {}) {
  await connectDB();
  const m = await Material.findById(materialId);
  if (!m) return;
  try {
    await setProgress(materialId, "Membaca materi…");
    const chunks = chunkText(m.text);
    await Chunk.deleteMany({ materialId });
    await Chunk.insertMany(chunks.map((text, index) => ({ materialId, index, text })));

    const source = m.text.length > MAX_CONTEXT ? await summarizeLong(materialId, m.title, m.text) : m.text;
    await setProgress(materialId, "Menyusun bab…");
    const note = await noteSettingsOf(materialId);
    const profile = (await userProfilePrompt(String(m.userId))) + note.prompt;
    const outline = await chatJSON(OutlineSchema, [
      { role: "system", content: SYSTEM_BASE + profile },
      {
        role: "user",
        content: `Susun kerangka belajar dari materi berjudul "${m.title}".

Format JSON:
{${autoTitle ? `
  "title": "judul catatan yang jelas & deskriptif sesuai isi materi, maks. 80 karakter",` : ""}
  "overview": "deskripsi materi 1 kalimat saja (maks. 20 kata) yang langsung menyebut topik-topik utamanya, tanpa basa-basi, sapaan, atau pertanyaan pemantik",
  "chapters": [{"title": "judul bab yang jelas & menarik, maks. 70 karakter, tanpa nomor", "points": ["3–6 poin inti yang wajib dibahas di bab ini"]}],
  "keyTerms": [{"term": "istilah", "definition": "definisi singkat"}]
}

Aturan: ${chapterRange(note.settings?.mode)} bab mengikuti alur logis materi (dari dasar ke lanjut), tiap bab fokus pada satu topik, tidak ada bab yang isinya tumpang tindih, dan SELURUH isi penting materi tercakup. 8–25 istilah penting.

MATERI:
${source}`,
      },
    ], { fast: true, maxTokens: 6000, feature: "unggah" });

    const titles = outline.chapters.map((c) => chapterTitle(c.title) || "Bab");
    let done = 0;
    await setProgress(materialId, `Menulis catatan ${titles.length} bab…`);
    const bodies = await mapLimit(outline.chapters, 3, async (c, i) => {
      try {
        return await writeChapter({
          material: m.title,
          title: titles[i],
          index: i,
          total: titles.length,
          points: c.points,
          others: titles.filter((_, j) => j !== i),
          source: await chapterSource(materialId, m.text, `${titles[i]} ${c.points.join(" ")}`),
          profile,
          feature: "unggah",
        });
      } catch (err) {
        // Satu bab gagal tidak menggagalkan semuanya: pakai poin kerangka (bisa ditulis ulang dari halaman bab).
        console.error("writeChapter", err);
        return c.points.map((p) => `- ${p}`).join("\n");
      } finally {
        done++;
        await setProgress(materialId, `Menulis catatan bab ${done} dari ${titles.length}…`);
      }
    });

    if (autoTitle && outline.title?.trim()) m.title = plainText(outline.title).slice(0, 150);
    m.summary = joinChapters(outline.overview, titles.map((title, i) => ({ title, body: bodies[i] })));
    m.keyTerms = outline.keyTerms as typeof m.keyTerms;
    m.status = "ready";
    m.error = undefined;
    await m.save();
    // Struktur bab baru: progres baca lama tidak berlaku lagi
    await Material.collection.updateOne({ _id: m._id }, { $unset: { readChapters: "", progress: "" } });
    await awardXpOnce(Material.collection, m._id, String(m.userId), XP.upload);
  } catch (err) {
    console.error("processMaterial", err);
    m.status = "error";
    m.error = err instanceof Error ? err.message : String(err);
    await m.save();
  }
}

export type ChapterSave = "ok" | "missing" | "moved" | "busy";

/**
 * Ganti isi bab ke-`index` tanpa menimpa perubahan lain yang tersimpan bersamaan (bab lain di tab lain, urutan bab,
 * pengantar yang diringkas AI): baca ringkasan terbaru, pastikan bab itu masih bab yang sama (`title`), lalu simpan
 * hanya bila ringkasan belum berubah sejak dibaca (dicoba ulang beberapa kali).
 * "moved" = daftar bab sudah diubah sehingga nomor itu kini bab lain; "busy" = terus bertabrakan dengan simpanan lain.
 */
export async function saveChapterBody(materialId: string, userId: string, index: number, title: string | undefined, body: string): Promise<ChapterSave> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("summary").lean();
    if (!m) return "missing";
    const { intro, chapters } = splitChapters(m.summary);
    if (!chapters[index]) return "missing";
    if (title !== undefined && chapters[index].title !== title) return "moved";
    chapters[index] = { ...chapters[index], body: demoteHeadings(body) };
    const res = await Material.updateOne({ _id: materialId, userId, summary: m.summary }, { $set: { summary: joinChapters(intro, chapters) } });
    if (res.matchedCount) return "ok";
  }
  return "busy";
}

/**
 * Tulis ulang satu bab dengan gaya catatan terbaru lalu simpan. Dipakai "Revisi dengan AI" dan "Laporkan kesalahan"
 * (`feedback` = perintah/laporan pengguna).
 */
export async function rewriteChapter(materialId: string, userId: string, index: number, feedback?: string) {
  const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("title summary text").lean();
  if (!m) throw new PublicError("Materi tidak ditemukan");
  const { chapters } = splitChapters(m.summary);
  const chapter = chapters[index];
  if (!chapter) throw new PublicError("Bab tidak ditemukan");
  const body = await writeChapter({
    material: m.title,
    title: chapter.title,
    index,
    total: chapters.length,
    points: [],
    others: chapters.filter((_, j) => j !== index).map((c) => c.title),
    source: await chapterSource(materialId, m.text, `${chapter.title} ${plainText(chapter.body).slice(0, 300)}`),
    profile: (await userProfilePrompt(userId)) + (await noteSettingsOf(materialId)).prompt,
    current: chapter.body,
    feedback,
    feature: "revisi-bab",
  });
  // AI butuh beberapa detik: simpan ke ringkasan TERBARU supaya suntingan bab lain selama menunggu tidak hilang
  const saved = await saveChapterBody(materialId, userId, index, chapter.title, body);
  if (saved === "moved") throw new PublicError("Daftar bab berubah saat AI menulis. Muat ulang halaman lalu coba lagi.");
  if (saved !== "ok") throw new PublicError("Catatan gagal disimpan. Coba lagi.");
  return body;
}

/**
 * "Ubah dengan AI" pada teks yang diseleksi di catatan bab (seperti Notion AI): tulis ulang hanya bagian itu sesuai
 * perintah (perjelas, sederhanakan, tambah contoh, …), setia pada catatan bab. `null` = materi/bab tidak ada.
 */
export async function reviseSelection(materialId: string, userId: string, index: number, text: string, instruction: string) {
  const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("title summary").lean();
  const c = splitChapters(m?.summary ?? "").chapters[index];
  if (!m || !c) return null;
  const profile = (await userProfilePrompt(userId)) + (await noteSettingsOf(materialId)).prompt;
  const raw = await chat(
    [
      { role: "system", content: `${SYSTEM_BASE} Kamu membantu merevisi SEBAGIAN catatan belajar mahasiswa agar mudah dipahami siapa pun.${profile}` },
      {
        role: "user",
        content: `Materi: "${m.title}", bab "${c.title}".
PERINTAH: ${instruction}

BAGIAN YANG DIPILIH (tulis ulang HANYA bagian ini sesuai perintah):
${text}

Aturan:
- Kembalikan HANYA teks pengganti dalam Markdown: tanpa kalimat pembuka/penutup, tanpa sapaan, tanpa blok kode pembungkus.
- Setia pada catatan bab di bawah; jangan mengarang fakta, angka, tahun, atau tokoh.
- Bahasa sederhana dan kalimat pendek; poin harus kalimat lengkap; analogi hanya bila benar-benar memperjelas.
- Subjudul hanya "###" atau "####". Rumus ditulis LaTeX $...$ / $$...$$.
- Gunakan bahasa yang sama dengan catatan.

CATATAN BAB (konteks):
${c.body.slice(0, 12_000)}`,
      },
    ],
    { temperature: 0.4, maxTokens: 2500, feature: "ubah-seleksi" },
  );
  return cleanNote(raw, c.title);
}

/** Sidik jari isi catatan (Ringkasan Kilat usang bila catatan berubah). */
export const summaryHash = (summary: string) => createHash("sha1").update(summary).digest("hex");

/**
 * Ringkasan Kilat untuk malam sebelum ujian: per bab poin inti, rumus, istilah, dan jebakan, disusun dari catatan bab
 * (Groq supaya cepat, cadangan DeepSeek). Disimpan di `Material.cheatSheet`; dibuat ulang bila catatan berubah atau `force`.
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
- **Istilah:** 2–4 istilah — arti singkat (hanya yang penting).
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

// Untuk keluaran JSON (kuis, flashcard, prediksi): profil murid mengatur bahasa & contoh, bukan formatnya.
const PERSONAL_JSON =
  " Sesuaikan tingkat bahasa, contoh, dan konteks soal/isi dengan profil murid di bawah (bila ada), tetapi tetap patuhi format JSON yang diminta. Rumus ditulis LaTeX ($...$).";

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
 * Jenis: pilihan ganda (4 opsi), benar/salah, atau isi titik-titik. Lewat Groq dengan penalaran (cadangan DeepSeek).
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

/** Cocokkan "topic" dari AI ke judul bab yang ada (abaikan huruf besar/kecil & awalan "Bab 2:"). */
function matchTopic(topic: string | undefined, chapters: string[]) {
  const key = (t: string) => t.toLowerCase().replace(/^(bab\s+)?\d+[.):]\s*/, "").replace(/\s+/g, " ").trim();
  const k = key(topic ?? "");
  return (k && chapters.find((c) => key(c) === k)) || "";
}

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
        // Groq (dengan penalaran) supaya peta cepat muncul; DeepSeek jadi cadangan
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

const ExplainSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  summary: z.string(),
  correct: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
  wrong: z.array(z.string()).default([]),
  followUp: z.string().default(""),
});
export type ExplainFeedback = z.infer<typeof ExplainSchema>;

/**
 * "Jelaskan dengan kata-katamu" (Teknik Feynman / self-explanation): mahasiswa menjelaskan isi bab tanpa melihat,
 * AI membandingkan dengan catatan bab lalu menunjukkan yang sudah tepat, yang terlewat, dan yang keliru.
 * `null` = materi/bab tidak ada.
 */
export async function explainFeedback(materialId: string, userId: string, index: number, text: string): Promise<ExplainFeedback | null> {
  const m = await Material.findOne({ _id: materialId, userId, status: "ready" }).select("title summary").lean();
  const c = splitChapters(m?.summary ?? "").chapters[index];
  if (!m || !c) return null;
  const profile = await userProfilePrompt(userId);
  const out = await chatJSON(
    ExplainSchema,
    [
      {
        role: "system",
        content: `${SYSTEM_BASE} Kali ini kamu dosen yang sabar dan hangat, menilai penjelasan mahasiswa dengan Teknik Feynman: kalau ia bisa menjelaskan dengan sederhana, berarti ia paham.${profile}`,
      },
      {
        role: "user",
        content: `Mahasiswa baru saja membaca bab "${c.title}" dari materi "${m.title}", lalu menjelaskannya dengan kata-katanya sendiri tanpa melihat catatan. Nilai pemahamannya dengan CATATAN BAB sebagai acuan.

Aturan penilaian:
- Nilai ketepatan dan kelengkapan GAGASAN INTI, bukan tata bahasa, ejaan, gaya santai, atau panjang tulisan. Bahasa sehari-hari dan analogi sendiri justru tanda paham.
- "score" 0–100: 85+ = gagasan inti lengkap & tepat; 60–84 = sebagian besar benar, ada yang terlewat; di bawah 60 = banyak yang terlewat atau keliru.
- "summary": 1–2 kalimat hangat yang menyebut kekuatan penjelasannya lalu satu hal terpenting untuk diperbaiki.
- "correct": maks. 3 poin yang sudah ia jelaskan dengan tepat (sebut spesifik).
- "missing": maks. 3 gagasan inti dari catatan yang belum ia sebut, masing-masing 1 kalimat yang menjelaskan isinya secara singkat.
- "wrong": hanya pernyataannya yang benar-benar keliru menurut catatan, tiap poin berisi pembetulannya. Kosongkan bila tidak ada.
- "followUp": 1 pertanyaan "mengapa" atau "bagaimana" yang mengajaknya berpikir lebih dalam tentang bab ini.
- Jangan menilai hal di luar isi bab. Jangan mengarang isi yang tidak ada di catatan. Tulis dalam bahasa yang sama dengan penjelasan mahasiswa.

Format JSON: {"score":0,"summary":"...","correct":["..."],"missing":["..."],"wrong":["..."],"followUp":"..."}

CATATAN BAB:
${c.body.slice(0, 20_000)}

PENJELASAN MAHASISWA:
${text}`,
      },
    ],
    { think: true, temperature: 0.2, maxTokens: 1500, feature: "jelaskan" },
  );
  return {
    ...out,
    score: Math.round(out.score),
    correct: out.correct.slice(0, 3),
    missing: out.missing.slice(0, 3),
    wrong: out.wrong.slice(0, 3),
  };
}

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

/** Ambil potongan materi paling relevan untuk pertanyaan (MongoDB text search), fallback ke awal materi. */
async function retrieveChunks(materialId: string, query: string, limit = 6) {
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

const shortened = new Set<string>(); // sekali per materi per proses server (juga bila AI gagal, supaya tidak diulang terus)

/**
 * Materi lama dengan deskripsi (pengantar ringkasan) panjang/kosong: AI menulis ulang jadi satu kalimat langsung ke inti,
 * lalu disimpan sebagai pengantar. Dipanggil di latar (`after`) saat halaman materi dibuka.
 */
export async function shortenOverview(materialId: string) {
  if (shortened.has(materialId)) return;
  shortened.add(materialId);
  try {
    const m = await Material.findOne({ _id: materialId, status: "ready" }).select("title summary").lean();
    if (!m) return;
    const { intro, chapters } = splitChapters(m.summary);
    if (isBrief(intro) || !chapters.length) return;
    const raw = await chat(
      [
        {
          role: "system",
          content: `Tulis deskripsi SANGAT singkat untuk sebuah materi kuliah: 1 kalimat saja (maks. 20 kata, maks. ${BRIEF_MAX - 30} karakter) yang langsung menyebut topik-topik utamanya. Tanpa basa-basi, sapaan, pertanyaan, emoji, tanda kutip, atau Markdown; jangan menambah hal yang tidak ada. Pakai bahasa yang sama dengan judul bab. Tulis HANYA kalimatnya.`,
        },
        {
          role: "user",
          content: `Judul materi: ${m.title}
Bab: ${chapters.map((c) => c.title).join("; ")}
Pengantar lama: ${leadText(intro || chapters[0].body, 600)}`,
        },
      ],
      { temperature: 0.3, maxTokens: 120, feature: "perbaiki-deskripsi" },
    );
    const text = plainText(raw.split("\n").find((l) => l.trim()) ?? "").replace(/^(deskripsi\s*:\s*)/i, "").replace(/^["'“”\s]+|["'“”\s]+$/g, "");
    if (text.length < 10 || text.length > BRIEF_MAX + 40) return;
    // Baca ulang: jangan menimpa catatan yang diedit selama AI menulis
    const fresh = await Material.findById(materialId).select("summary").lean();
    if (!fresh) return;
    await Material.updateOne(
      { _id: materialId, summary: fresh.summary },
      { $set: { summary: joinChapters(text, splitChapters(fresh.summary).chapters) } },
    );
  } catch (err) {
    console.error("shortenOverview", err);
  }
}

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
Kamu adalah AI Tutor yang sabar dan menyenangkan. Jelaskan konsep bertahap dengan bahasa sederhana dan paragraf pendek. Utamakan contoh nyata dari materinya; analogi hanya bila benar-benar memperjelas, lalu jelaskan kaitannya. Jangan membuka setiap jawaban dengan sapaan atau nama pengguna. Gunakan Markdown (subjudul ###, poin bila perlu, **tebal** untuk istilah kunci, tabel untuk perbandingan). Rumus dan notasi ditulis LaTeX: inline $...$ dan blok $$...$$ (jangan \\( \\) atau \\[ \\]). Bila menjelaskan dari materi, sebutkan bagian/bab asalnya agar mudah dirujuk. Jika pertanyaan di luar materi, tetap bantu namun beri tahu bahwa itu di luar materi. Akhiri penjelasan panjang dengan satu pertanyaan cek pemahaman singkat.${profile}${context}`,
    },
    ...history.slice(-20),
  ];
}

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
    const profile = await userProfilePrompt(String(p.userId));
    const material = p.materialId ? await materialContext(String(p.materialId), 25_000).catch(() => null) : null;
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
    const saved = await ExamPrediction.updateOne({ _id: p._id }, { analysis: result.analysis, items: result.items, status: "ready", $unset: { error: 1 } });
    if (saved.matchedCount) await awardXpOnce(ExamPrediction.collection, p._id, String(p.userId), XP.examPrediction);
  } catch (err) {
    console.error("processExamPrediction", err);
    await ExamPrediction.updateOne({ _id: p._id }, { status: "error", error: err instanceof Error ? err.message : String(err) }).catch(() => {});
  }
}
