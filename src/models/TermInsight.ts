import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Penjelasan mendalam satu istilah materi ("Pahami lebih dalam" di halaman Istilah), dibuat AI sekali lalu disimpan. */
const TermInsightSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true },
    term: { type: String, required: true }, // huruf kecil
    simple: String, // penjelasan sederhana
    example: String, // contoh nyata / analogi
    why: String, // kenapa penting di materi ini
    confusion: String, // yang sering tertukar/keliru (boleh kosong)
  },
  { timestamps: true },
);
TermInsightSchema.index({ materialId: 1, term: 1 }, { unique: true });

export const TermInsight: Model<InferSchemaType<typeof TermInsightSchema>> =
  models.TermInsight || model("TermInsight", TermInsightSchema);
