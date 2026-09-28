import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const FlashcardSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["materi", "vocab"], default: "materi" },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", index: true }, // wajib untuk kind "materi"
    front: String,
    back: String,
    topic: String, // judul bab materi (untuk mengelompokkan kartu di tab Kelola)
    // Detail kosakata (kind "vocab", data lama English Lab yang sudah dihapus)
    vocab: {
      word: String,
      pos: String, // part of speech
      ipa: String,
      meaning: String, // arti Indonesia
      definition: String, // definisi Inggris
      example: String,
      exampleId: String,
      synonyms: [String],
      level: String, // CEFR
    },
    // SM-2
    ease: { type: Number, default: 2.5 },
    interval: { type: Number, default: 0 },
    repetitions: { type: Number, default: 0 },
    dueAt: { type: Date, default: () => new Date() },
    reviewedAt: Date, // kosong = kartu baru (belum pernah diulas)
  },
  { timestamps: true },
);
FlashcardSchema.index({ userId: 1, kind: 1, "vocab.word": 1 });

export const Flashcard: Model<InferSchemaType<typeof FlashcardSchema>> =
  models.Flashcard || model("Flashcard", FlashcardSchema);
