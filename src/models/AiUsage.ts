import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Pemakaian AI per fitur per hari (WIB): jumlah panggilan dan token input/output dari respons penyedia — untuk
 * memantau beban & biaya AI per fitur di /admin/konten. Chat (stream) dicatat sebagai taksiran dari panjang teks.
 * Tidak per pengguna: ini ukuran biaya seluruh aplikasi (kejadian per pengguna sudah ada di model Event).
 */
const AiUsageSchema = new Schema({
  day: { type: String, required: true }, // YYYY-MM-DD (WIB)
  feature: { type: String, required: true }, // mis. "unggah", "chat", "buat-kuis"
  calls: { type: Number, default: 0 },
  tokensIn: { type: Number, default: 0 },
  tokensOut: { type: Number, default: 0 },
  lastAt: Date,
});
AiUsageSchema.index({ day: 1, feature: 1 }, { unique: true });
AiUsageSchema.index({ day: 1 });

export const AiUsage: Model<InferSchemaType<typeof AiUsageSchema>> = models.AiUsage || model("AiUsage", AiUsageSchema);
