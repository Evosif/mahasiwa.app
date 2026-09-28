import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ChatThreadSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["tutor", "tugas"], required: true }, // "tugas" = Bantuan Tugas lama (fitur dihapus 2026-09-27, data dibiarkan)
    materialId: { type: Schema.Types.ObjectId, ref: "Material" },
    title: String,
    // Untuk "tugas": teks soal & mode pengerjaan
    problem: String,
    mode: { type: String, enum: ["pemandu", "penjelasan", "periksa"], default: "pemandu" },
    messages: [
      { role: { type: String, enum: ["user", "assistant"] }, content: String, createdAt: { type: Date, default: Date.now }, _id: false },
    ],
  },
  { timestamps: true },
);

export const ChatThread: Model<InferSchemaType<typeof ChatThreadSchema>> =
  models.ChatThread || model("ChatThread", ChatThreadSchema);
