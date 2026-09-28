import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Satu koleksi prediksi: soal ujian lama yang diunggah + soal prediksi buatan AI. */
const ExamPredictionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    subject: { type: String, default: "" },
    notes: { type: String, default: "" }, // kisi-kisi / pesan dosen dari mahasiswa
    sources: [{ name: String, size: Number, _id: false }],
    text: { type: String, default: "" }, // teks soal lama (gabungan semua file)
    materialId: { type: Schema.Types.ObjectId, ref: "Material" },
    count: { type: Number, default: 10 },
    xpAwardedAt: Date, // XP sudah diberikan (lihat awardXpOnce di src/lib/xp.ts)
    status: { type: String, enum: ["processing", "ready", "error"], default: "processing" },
    error: String,
    analysis: { type: String, default: "" },
    items: [
      {
        question: String,
        type: { type: String },
        options: [String],
        answer: String,
        reason: String,
        chance: String,
        topic: String,
        _id: false,
      },
    ],
  },
  { timestamps: true },
);

export const ExamPrediction: Model<InferSchemaType<typeof ExamPredictionSchema>> =
  models.ExamPrediction || model("ExamPrediction", ExamPredictionSchema);
