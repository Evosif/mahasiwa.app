import "server-only";
import { z } from "zod";
import { chat, chatJSON, type ChatMessage } from "./ai";
import { materialContext } from "./study";

const BASE =
  "Kamu adalah dosen & tutor Pendidikan Bahasa Inggris (ELT) yang ramah untuk mahasiswa Indonesia. Penjelasan dalam Bahasa Indonesia, contoh dan koreksi dalam bahasa Inggris yang natural dan akurat.";

// ---------- Vocabulary ----------

const VocabItem = z.object({
  word: z.string(),
  pos: z.string().default(""),
  ipa: z.string().default(""),
  meaning: z.string(),
  definition: z.string().default(""),
  example: z.string().default(""),
  exampleId: z.string().default(""),
  synonyms: z.array(z.string()).default([]),
  level: z.string().default(""),
});
export type VocabItem = z.infer<typeof VocabItem>;
const VocabList = z.object({ items: z.array(VocabItem) });

const VOCAB_FORMAT = `Format JSON: {"items":[{"word":"kata dasar","pos":"noun/verb/adj/adv/phrase","ipa":"/IPA Amerika/","meaning":"arti Indonesia singkat","definition":"English learner's definition (1 kalimat)","example":"contoh kalimat natural, konteks akademik/sehari-hari","exampleId":"terjemahan contoh","synonyms":["maks 3"],"level":"A1-C2"}]}`;

export async function enrichVocab(words: string[]) {
  const { items } = await chatJSON(VocabList, [
    { role: "system", content: BASE },
    { role: "user", content: `Lengkapi entri kamus pelajar untuk kata/frasa berikut (perbaiki ejaan jika salah):\n${words.join("\n")}\n\n${VOCAB_FORMAT}` },
  ]);
  return items;
}

export async function extractVocab(materialId: string, count: number) {
  const ctx = await materialContext(materialId, 30_000);
  const { items } = await chatJSON(VocabList, [
    { role: "system", content: BASE },
    {
      role: "user",
      content: `Pilih ${count} kosakata bahasa Inggris paling penting/akademik (level B1–C1) dari materi "${ctx.title}" yang layak dihafal mahasiswa. Jika materi berbahasa Indonesia, pilih padanan istilah bahasa Inggris untuk konsep kuncinya.\n\n${VOCAB_FORMAT}\n\nMATERI:\n${ctx.text}`,
    },
  ]);
  return items.slice(0, count);
}

// ---------- Cek Tulisan (Bahasa Indonesia & Inggris) ----------

const WRITER =
  "Kamu dosen pembimbing penulisan akademik yang teliti namun suportif untuk mahasiswa Indonesia. Kamu menguasai kaidah Bahasa Indonesia (EYD V/PUEBI & KBBI) dan bahasa Inggris akademik.";

export const LANGUAGES = [
  { key: "id", label: "Bahasa Indonesia" },
  { key: "en", label: "Bahasa Inggris" },
] as const;

export const TASK_TYPES = [
  { key: "makalah", label: "Makalah / esai kuliah" },
  { key: "laporan", label: "Laporan praktikum / observasi" },
  { key: "skripsi", label: "Skripsi / proposal (per bab)" },
  { key: "artikel", label: "Artikel / opini" },
  { key: "abstrak", label: "Abstrak / ringkasan" },
  { key: "surat", label: "Email / surat formal" },
  { key: "ielts", label: "Essay IELTS / TOEFL (Inggris)" },
  { key: "bebas", label: "Bebas" },
] as const;

export const WRITING_ASPECTS = [
  { key: "content", label: "Isi & argumen" },
  { key: "structure", label: "Struktur & alur" },
  { key: "language", label: "Diksi & gaya bahasa" },
  { key: "mechanics", label: "Ejaan & tata bahasa" },
] as const;

const Correction = z.object({
  original: z.string(),
  corrected: z.string(),
  explanation: z.string(),
  type: z.string().default("tata bahasa"),
});

const EssayFeedback = z.object({
  overall: z.string(),
  score: z.number().min(0).max(100),
  band: z.number().min(0).max(9).nullable().default(null),
  scores: z.object({ content: z.number(), structure: z.number(), language: z.number(), mechanics: z.number() }),
  strengths: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  corrections: z.array(Correction).default([]),
  revised: z.string(),
});
export type EssayFeedback = z.infer<typeof EssayFeedback>;

/** Buang koreksi ganda / tumpang-tindih (model kadang mengulang kesalahan yang sama dalam kutipan lebih panjang). */
function dedupe<T extends { original: string; corrected: string }>(list: T[]) {
  const kept: T[] = [];
  for (const c of list) {
    const o = c.original.trim().toLowerCase();
    if (!o || o === c.corrected.trim().toLowerCase()) continue;
    if (kept.some((k) => { const ko = k.original.trim().toLowerCase(); return ko.includes(o) || o.includes(ko); })) continue;
    kept.push(c);
  }
  return kept;
}

export async function reviewEssay(taskType: string, language: string, prompt: string, text: string, profile: string) {
  const task = TASK_TYPES.find((t) => t.key === taskType)?.label ?? "Bebas";
  const en = language === "en";
  const fb = await chatJSON(EssayFeedback, [
    { role: "system", content: WRITER + profile },
    {
      role: "user",
      content: `Nilai tulisan mahasiswa berikut.
Bahasa tulisan: ${en ? "Inggris" : "Indonesia"}
Jenis tulisan: ${task}
${prompt ? `Soal/instruksi: ${prompt}\n` : ""}
Aturan:
- Skor 0–100 per aspek: content (isi, ketepatan, kekuatan argumen & bukti), structure (struktur, paragraf, alur & kohesi), language (diksi, keefektifan kalimat, ragam akademik), mechanics (${en ? "grammar, spelling, punctuation" : "ejaan EYD V, kata baku KBBI, tanda baca, tata kalimat"}). "score" = rata-rata dibulatkan.
- "band": ${en ? "perkiraan band IELTS 0–9 (boleh .5)" : "null"}.
- "corrections": SEMUA kesalahan penting (maks 25). "original" = kutipan PERSIS dari teks, HANYA bagian yang salah (1–6 kata, bukan satu kalimat penuh), "corrected" = versi benar, "explanation" = alasan singkat dalam Bahasa Indonesia${en ? "" : " (sebut kaidahnya, mis. kata baku, penulisan di-, kalimat tidak efektif)"}, "type" = tata bahasa | ejaan | diksi | tanda baca | kalimat efektif | gaya.
- "overall": 2–3 kalimat ringkasan penilaian (Bahasa Indonesia).
- "strengths" & "improvements": 2–4 poin (Bahasa Indonesia), improvements berupa saran konkret.
- "revised": versi perbaikan utuh dalam bahasa aslinya, mempertahankan ide & gaya penulis (bukan ditulis ulang total).

Format JSON: {"overall":"","score":75,"band":${en ? "6.5" : "null"},"scores":{"content":75,"structure":70,"language":72,"mechanics":80},"strengths":[],"improvements":[],"corrections":[{"original":"","corrected":"","explanation":"","type":"ejaan"}],"revised":""}

TULISAN:
"""
${text}
"""`,
    },
  ]);
  return { ...fb, band: en ? fb.band : null, corrections: dedupe(fb.corrections) };
}

// ---------- Speaking ----------

export const SPEAKING_MODES = [
  { key: "daily", label: "Percakapan sehari-hari", desc: "Pertanyaan santai tentang diri, hobi, kampus" },
  { key: "ielts1", label: "IELTS Part 1", desc: "Pertanyaan pendek tentang topik familiar" },
  { key: "ielts2", label: "IELTS Part 2 (cue card)", desc: "Bicara 1–2 menit tentang satu topik" },
  { key: "opinion", label: "Opini & diskusi", desc: "Setuju/tidak setuju dengan alasan" },
  { key: "teaching", label: "Microteaching", desc: "Latihan membuka kelas / menjelaskan materi ke siswa" },
  { key: "interview", label: "Wawancara kerja / beasiswa", desc: "Pertanyaan interview dalam bahasa Inggris" },
] as const;

export async function speakingQuestion(mode: string) {
  const m = SPEAKING_MODES.find((x) => x.key === mode) ?? SPEAKING_MODES[0];
  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
  const q = await chat(
    [
      { role: "system", content: BASE },
      {
        role: "user",
        content: `Buat SATU soal latihan speaking bahasa Inggris untuk mahasiswa, jenis: ${m.label} (${m.desc}). Angkat tema: ${topic}. Untuk cue card sertakan "You should say:" dengan 3–4 poin. Untuk microteaching beri situasi kelas (jenjang & materi) yang harus diperankan. Tulis HANYA soalnya dalam bahasa Inggris — tanpa judul, label, nomor, atau pengantar.`,
      },
    ],
    { temperature: 1 },
  );
  // Buang judul/label yang kadang tetap ditulis model.
  return q.replace(/^\s*(#+\s*)?\**\s*(IELTS|Question|Soal|Part)\b[^\n]*\n+/i, "").trim();
}

const TOPICS = [
  "teknologi & media sosial", "lingkungan", "makanan & budaya Indonesia", "pendidikan & sekolah", "pekerjaan impian",
  "perjalanan & tempat wisata", "keluarga & teman", "kesehatan & olahraga", "buku, film & musik", "kehidupan kampus",
  "kota & desa", "belanja & uang", "tradisi & hari raya", "hobi & waktu luang", "cuaca & musim", "transportasi",
];

const SpeakingFeedback = z.object({
  overall: z.string(),
  band: z.number().min(0).max(9),
  scores: z.object({ fluency: z.number(), grammar: z.number(), vocabulary: z.number(), coherence: z.number() }),
  fillers: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  corrections: z.array(Correction).default([]),
  betterAnswer: z.string(),
  tips: z.array(z.string()).default([]),
});
export type SpeakingFeedback = z.infer<typeof SpeakingFeedback>;

export async function speakingFeedback(question: string, transcript: string, seconds: number, profile: string) {
  const words = transcript.split(/\s+/).filter(Boolean).length;
  const wpm = seconds > 0 ? Math.round((words / seconds) * 60) : 0;
  const fb = await chatJSON(SpeakingFeedback, [
    { role: "system", content: BASE + profile },
    {
      role: "user",
      content: `Nilai jawaban speaking mahasiswa (dari transkrip otomatis Whisper — abaikan kesalahan tanda baca, dan jangan menilai pelafalan secara pasti karena hanya dari teks).
Soal: ${question}
Durasi: ${Math.round(seconds)} detik, ${words} kata (${wpm} kata/menit).

Aturan:
- Skor 0–9 (boleh .5) untuk fluency (lancar, panjang jawaban, kecepatan wajar 110–160 wpm), grammar, vocabulary, coherence. band = rata-rata dibulatkan ke .5.
- "fillers": kata pengisi yang muncul (um, uh, like, you know, …).
- "corrections": maks 10 kalimat/frasa yang salah — "original" kutipan dari transkrip, "corrected", "explanation" (Bahasa Indonesia), "type".
- "betterAnswer": contoh jawaban yang lebih baik dengan ide yang sama, level sedikit di atas kemampuan mahasiswa (±120–180 kata).
- "overall", "strengths", "tips" (3 tips praktis) dalam Bahasa Indonesia.

Format JSON: {"overall":"","band":6,"scores":{"fluency":6,"grammar":6,"vocabulary":6,"coherence":6},"fillers":[],"strengths":[],"corrections":[{"original":"","corrected":"","explanation":"","type":"grammar"}],"betterAnswer":"","tips":[]}

TRANSKRIP:
"""
${transcript}
"""`,
    },
  ]);
  return { ...fb, corrections: dedupe(fb.corrections), wpm };
}

// ---------- Alat AI cepat ----------

const HELPER =
  "Kamu asisten akademik untuk mahasiswa Indonesia semua jurusan. Jawab ringkas, rapi (Markdown), dan akurat. Penjelasan dalam Bahasa Indonesia kecuali diminta lain.";

export const TOOLS = {
  parafrase: {
    label: "Parafrase",
    placeholder: "Tempel kalimat/paragraf (Indonesia atau Inggris) yang ingin diparafrase…",
    system: `${HELPER}
Parafrase teks pengguna dalam BAHASA YANG SAMA dengan teks aslinya, dalam 3 versi berjudul: **Akademik formal**, **Sederhana & jelas**, **Ringkas**. Pertahankan makna, data, dan istilah teknis; ubah struktur kalimat, bukan sekadar sinonim. Akhiri dengan pengingat singkat: parafrase tetap wajib mencantumkan sitasi sumber asli.`,
  },
  ejaan: {
    label: "Cek Ejaan & Grammar",
    placeholder: "Tempel teks bahasa Indonesia atau Inggris…",
    system: `${HELPER}
Periksa teks pengguna. Jika berbahasa Indonesia gunakan kaidah EYD V/PUEBI, kata baku KBBI, dan kalimat efektif; jika berbahasa Inggris periksa grammar, spelling, dan punctuation. Output Markdown:
### Versi perbaikan
(teks lengkap yang sudah diperbaiki; tebalkan bagian yang diubah dengan **…**)
### Koreksi
Tabel | Salah | Benar | Alasan |. Jika tidak ada kesalahan, katakan teks sudah baik dan beri 1 saran gaya.`,
  },
  terjemah: {
    label: "Terjemah",
    placeholder: "Tempel teks bahasa Indonesia atau Inggris…",
    system: `${HELPER}
Terjemahkan teks pengguna: bahasa Indonesia → bahasa Inggris, bahasa lain → bahasa Indonesia. Gunakan ragam akademik yang natural (bukan kata per kata). Output: terjemahan saja, lalu di bawah garis "---" beri 2–4 catatan singkat pilihan istilah penting.`,
  },
  sitasi: {
    label: "Buat Sitasi",
    placeholder: "Tempel info sumber: judul, penulis, tahun, penerbit/jurnal, volume, halaman, DOI atau URL…",
    system: `${HELPER}
Susun daftar pustaka dari info sumber yang diberikan pengguna. Output Markdown dengan heading: **APA 7** (tanpa kota penerbit; sertakan DOI/URL bila ada), **MLA 9**, **Harvard**, **IEEE**, lalu **Kutipan dalam teks (APA)** berisi contoh parafrase & kutipan langsung. Tulis judul yang perlu dimiringkan dengan *italic*. JANGAN mengarang data yang tidak ada — tulis [lengkapi: …] untuk bagian yang hilang, dan akhiri dengan pengingat untuk mengecek ulang ke sumber aslinya.`,
  },
  ringkas: {
    label: "Ringkas Teks",
    placeholder: "Tempel artikel, jurnal, atau bacaan panjang…",
    system: `${HELPER}
Ringkas teks pengguna dalam Bahasa Indonesia: **Inti dalam 1 kalimat**, lalu **Poin penting** (5–8 butir), **Istilah kunci** (dengan arti singkat), dan **Pertanyaan untuk dipikirkan** (2 butir). Jangan menambah informasi yang tidak ada di teks.`,
  },
} as const;
export type ToolKey = keyof typeof TOOLS;

// ---------- Modul Ajar (semua mata pelajaran) ----------

export const GRADES = ["SD kelas 1–3", "SD kelas 4–6", "SMP kelas VII", "SMP kelas VIII", "SMP kelas IX", "SMA/SMK kelas X", "SMA/SMK kelas XI", "SMA/SMK kelas XII", "Kursus / umum"];
export const APPROACHES = ["Problem-Based Learning (PBL)", "Project-Based Learning (PjBL)", "Discovery Learning", "Inquiry Learning", "Cooperative Learning", "Genre-Based Approach (bahasa)", "PPP (Presentation–Practice–Production)", "Task-Based Learning"];
export const SUBJECTS = ["Bahasa Inggris", "Bahasa Indonesia", "Bahasa Arab", "Matematika", "IPA", "IPS", "PPKn", "Pendidikan Agama Islam", "Informatika", "Seni Budaya", "PJOK", "Ekonomi", "Biologi", "Fisika", "Kimia", "Sejarah", "Geografi", "Sosiologi"];

export function lessonPlanMessages(i: { subject: string; grade: string; topic: string; approach: string; duration: string; meetings: number; notes: string }, profile: string): ChatMessage[] {
  const lang = /inggris/i.test(i.subject) ? "bahasa Inggris" : /arab/i.test(i.subject) ? "bahasa Arab" : null;
  return [
    { role: "system", content: `Kamu guru berpengalaman & ahli Kurikulum Merdeka yang membantu mahasiswa keguruan menyusun Modul Ajar untuk PPL/microteaching. Tulis dalam Bahasa Indonesia yang rapi.${profile}` },
    {
      role: "user",
      content: `Susun MODUL AJAR ${i.subject} (Kurikulum Merdeka) yang siap dipakai untuk PPL/microteaching.
- Mata pelajaran: ${i.subject}
- Jenjang/kelas: ${i.grade}
- Topik/materi: ${i.topic}
- Pendekatan/model: ${i.approach}
- Alokasi waktu: ${i.duration} × ${i.meetings} pertemuan
${i.notes ? `- Catatan tambahan: ${i.notes}` : ""}

Tulis dalam Markdown${lang ? ` (teks/dialog/contoh untuk siswa dalam ${lang}, sertakan classroom language guru dalam ${lang})` : ""} dengan bagian:
# Modul Ajar — {judul}
## A. Informasi Umum (identitas, kompetensi awal, profil pelajar Pancasila, sarana & prasarana, target peserta didik, model pembelajaran)
## B. Komponen Inti
### Capaian Pembelajaran (fase sesuai jenjang)
### Tujuan Pembelajaran (rumusan ABCD)
### Pemahaman Bermakna
### Pertanyaan Pemantik
### Kegiatan Pembelajaran — per pertemuan: tabel | Tahap | Kegiatan Guru | Kegiatan Siswa | Waktu | untuk Pendahuluan, Inti (ikuti sintaks ${i.approach}), Penutup.
### Asesmen (diagnostik, formatif, sumatif) + rubrik penilaian dalam tabel
### Pengayaan & Remedial
### Refleksi Guru & Siswa
## C. Lampiran (LKPD singkat dengan soal/aktivitas, bahan bacaan, glosarium, daftar pustaka)`,
    },
  ];
}
