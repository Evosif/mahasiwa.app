import "server-only";
import { z } from "zod";
import { chat, chatJSON } from "../ai";
import { chunkText } from "../chunk";
import { connectDB } from "../db";
import { PublicError } from "../errors";
import { Material } from "@/models/Material";
import { Chunk } from "@/models/Chunk";
import { chapterRange } from "../note-settings";
import { BRIEF_MAX, chapterTitle, demoteHeadings, isBrief, joinChapters, leadText, plainText, splitChapters } from "../chapters";
import { awardXpOnce, XP } from "../xp";
import { userProfilePrompt } from "./profile";
import { MAX_CONTEXT, SYSTEM_BASE, cleanMarkdown, noteSettingsOf, retrieveChunks, setProgress } from "./shared";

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
 * Dipakai saat materi diproses dan saat bab ditulis ulang. Ringkas & mudah dipahami itu tujuannya (pemilik, 2026-10-15); kedalaman mengikuti profil onboarding dan mode catatan (note-settings.ts).
 */
const NOTE_STYLE = `Tugasmu menulis CATATAN BELAJAR untuk SATU bab dalam Markdown yang MUDAH DIPAHAMI siapa pun: mahasiswa semua jurusan maupun orang awam yang baru mengenal topiknya. Tujuannya pembaca PAHAM, bukan sekadar hafal.

Susunan (urut):
1. Pembuka 1–2 kalimat yang langsung menyebut bab ini tentang apa dan kenapa penting/berguna. Bahasa lugas. Tanpa sapaan, tanpa menyebut nama pembaca, tanpa basa-basi ("Yuk kita bedah", "Halo", "Pada bab ini akan dibahas"), dan tanpa perumpamaan di pembuka.
2. Istilah kunci yang baru dijelaskan artinya dengan kata sederhana saat pertama kali muncul. Bila ada 3 atau lebih istilah baru, boleh didahului daftar singkat "### Istilah penting" (istilah tebal + arti satu kalimat).
3. Isi: 2–5 subjudul "###" (boleh "####" untuk sub-bagian; JANGAN "#" atau "##"). Subjudul harus jelas menyebut isi bagiannya (mis. "Kondisi Politik 1945–1949", "Cara Menghitung Elastisitas"), BUKAN judul puitis, plesetan, atau kiasan. Urutkan dari dasar ke lanjut, atau sesuai urutan waktu.
   Di tiap bagian: gagasan utamanya dulu (1 kalimat), lalu penjelasan kenapa/bagaimana, lalu contoh nyata yang ada di materi (peristiwa, kasus, data, tokoh, soal).
4. Satu kutipan "> **💡 Intinya:** ..." (1–2 kalimat) yang merangkum hal terpenting bab.
5. Akhiri dengan "### Cek pemahaman": 2 pertanyaan yang meminta pembaca menjelaskan atau menerapkan (bukan menghafal), tanpa jawaban.

Aturan bahasa:
- Kalimat pendek (±20 kata), satu gagasan per kalimat, 2–3 kalimat per paragraf. Pakai kata sehari-hari; istilah teknis atau asing selalu dijelaskan.
- Daftar poin hanya untuk hal yang memang berupa daftar, langkah, atau ciri. Setiap poin harus kalimat lengkap yang bisa dipahami sendiri, bukan potongan kata.
- Utamakan contoh nyata dari materinya. Analogi hanya bila konsepnya abstrak dan analogi itu benar-benar memperjelas: tulis dalam satu kalimat lalu jelaskan kaitannya secara eksplisit. Jangan memaksakan analogi, terutama untuk materi sejarah, hukum, atau fakta.
- **Tebalkan** istilah kunci dan kalimat inti secukupnya.
- Pakai tabel Markdown untuk perbandingan, klasifikasi, kronologi/periode waktu, atau data.
- Semua rumus dan notasi matematika/statistika/fisika/kimia/ekonomi WAJIB LaTeX: inline $...$ dan blok $$...$$ (di baris sendiri). Jangan memakai \\( \\) atau \\[ \\]. Untuk soal hitungan, tunjukkan langkah penyelesaiannya.
- Setia pada materi sumber. Boleh menambah penjelasan umum yang pasti benar untuk memperjelas, tetapi jangan mengarang data, angka, tahun, atau kutipan.
- RINGKAS dan MUDAH DIPAHAMI itu tujuannya: catatan ini RINGKASAN dari materi, bukan materi yang ditulis ulang panjang-lebar. Buang kalimat pengantar, pengulangan, dan penjelasan yang tidak menambah pemahaman — setiap kalimat harus membantu pembaca paham. Semua konsep penting bab tetap tercakup; kedalaman dan panjangnya ikut PROFIL MURID (waktu belajar & cara belajarnya) dan PENGATURAN CATATAN, bukan gaya bebas.
- PROFIL MURID di bawah adalah REFERENSI UTAMA catatan ini: sesuaikan bahasa, contoh, penekanan, dan kedalaman dengannya, tetapi JANGAN menyapa atau menyebut namanya di catatan. Bila PENGATURAN CATATAN berbeda, PENGATURAN CATATAN yang diutamakan.
- Langsung tulis isinya: tanpa judul bab di awal, tanpa kalimat seperti "Berikut catatannya", dan tanpa membungkus jawaban dengan blok kode.`;

/** Rapikan keluaran AI untuk isi bab: buang pembungkus kode & judul ganda, samakan penanda LaTeX, turunkan heading. */
function cleanNote(raw: string, title: string) {
  let md = cleanMarkdown(raw);
  const first = md.split("\n", 1)[0];
  if (/^#{1,3}\s/.test(first) && plainText(first).toLowerCase() === plainText(title).toLowerCase()) md = md.slice(first.length).trim();
  return demoteHeadings(md);
}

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
    // Groq/Qwen dengan penalaran (`fast`), model kedua cadangan. Batas token longgar: catatan tidak dipotong.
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
  let savedReady = false;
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

    const title = autoTitle && outline.title?.trim() ? plainText(outline.title).slice(0, 150) : m.title;
    const summary = joinChapters(outline.overview, titles.map((t, i) => ({ title: t, body: bodies[i] })));
    await Material.updateOne(
      { _id: m._id },
      {
        $set: { title, summary, keyTerms: outline.keyTerms, status: "ready" },
        $unset: { error: 1, readChapters: 1, progress: 1 }, // struktur bab baru: progres baca lama tidak berlaku lagi
      },
    );
    savedReady = true;
  } catch (err) {
    console.error("processMaterial", err);
    // Hanya tandai gagal bila materi belum sempat tersimpan "ready" (mis. error sesudah simpan tidak menimpa hasil).
    await Material.updateOne(
      { _id: m._id, status: "processing" },
      { $set: { status: "error", error: err instanceof Error ? err.message : String(err) }, $unset: { progress: 1 } },
    ).catch(() => {});
  }
  // Penghargaan XP berdiri sendiri: kegagalannya tidak boleh mengubah materi yang sudah "ready" jadi galat.
  if (savedReady) await awardXpOnce(Material.collection, m._id, String(m.userId), XP.upload).catch((err) => console.error("awardXpOnce", err));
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
