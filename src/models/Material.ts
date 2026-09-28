import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const MaterialSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    subject: { type: String, default: "" },
    // File pertama (dipakai ikon kartu & data lama); semua file ada di `files`.
    fileName: String,
    filePath: String,
    mimeType: String,
    size: Number,
    files: [{ name: String, path: String, mimeType: String, size: Number, _id: false }],
    // Materi dari video YouTube (transkrip subtitle ada di `text`; lihat src/lib/youtube-transcript.ts)
    youtube: { videoId: String, title: String, channel: String, seconds: Number, lang: String, auto: Boolean },
    // Pengaturan "Atur Catatan": mode (kilat/standar/lengkap), gaya penulisan, bahasa (lihat src/lib/note-settings.ts)
    noteSettings: { mode: String, tone: String, language: String },
    text: { type: String, default: "" },
    status: { type: String, enum: ["processing", "ready", "error"], default: "processing" },
    error: String,
    summary: { type: String, default: "" },
    keyTerms: [{ term: String, definition: String, _id: false }],
    // Prediksi soal ujian materi (lihat generatePredictions di src/lib/study.ts). `type` = tingkat berpikir (Bloom),
    // `attempt` = jawaban terakhir pengguna + penilaian AI (gradePrediction).
    predictions: [
      {
        question: String,
        type: { type: String },
        answer: String,
        reason: String,
        chapter: String,
        likelihood: String,
        hint: String,
        points: [String],
        outline: String,
        attempt: Schema.Types.Mixed,
        _id: false,
      },
    ],
    xpAwardedAt: Date, // XP upload sudah diberikan (lihat awardXpOnce di src/lib/xp.ts)
    readChapters: [Number], // nomor bab (mulai 0) yang sudah ditandai selesai dibaca
    // Ringkasan Kilat (lembar ringkas sebelum ujian); `hash` = sidik jari ringkasan saat dibuat
    cheatSheet: { hash: String, md: String, at: Date },
    explainedChapters: [Number], // bab yang sudah dijelaskan dengan kata sendiri (nilai ≥ 60, dapat XP sekali)
    progress: String, // tahap proses AI yang sedang berjalan (ditampilkan di StatusPoller)
    // Tautan publik "Bagikan" (/b/[token]): bab (nomor mulai 0) & flashcard yang boleh dilihat tanpa akun
    share: { token: String, chapters: [Number], flashcards: Boolean, views: Number },
  },
  { timestamps: true },
);
MaterialSchema.index({ "share.token": 1 }, { sparse: true });

export const Material: Model<InferSchemaType<typeof MaterialSchema>> =
  models.Material || model("Material", MaterialSchema);
