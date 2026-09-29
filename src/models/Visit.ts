import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Satu sesi pemakaian (dari detak UsageTracker → /api/track). Sesi baru bila jeda > 30 menit.
 * `activeSec` hanya menghitung waktu tab terlihat & ada gerakan dalam 2 menit terakhir (tab yang ditinggal tidak dihitung).
 * `sections` = detik aktif per bagian, `hits` = berapa kali bagian dibuka; `entry`/`exit` = bagian pertama/terakhir.
 */
const VisitSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true }, // YYYY-MM-DD (WIB) saat sesi dimulai
  startAt: { type: Date, required: true },
  lastAt: { type: Date, required: true },
  activeSec: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  sections: { type: Map, of: Number, default: {} },
  hits: { type: Map, of: Number, default: {} },
  entry: { type: String, default: "" },
  exit: { type: String, default: "" },
  device: { type: String, default: "desktop" }, // hp | tablet | desktop
  pwa: { type: Boolean, default: false }, // dibuka dari "Tambahkan ke layar utama"
});
VisitSchema.index({ userId: 1, lastAt: -1 });
VisitSchema.index({ day: 1 });

export const Visit: Model<InferSchemaType<typeof VisitSchema>> = models.Visit || model("Visit", VisitSchema);
