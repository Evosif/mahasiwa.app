import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Pengukuran sederhana pemakaian fitur (tanpa layanan luar): satu dokumen per pengguna × nama kejadian × hari (WIB)
 * dengan jumlahnya. Dipakai halaman /admin (retensi, fitur yang dibuka vs dipakai). Lihat src/lib/track.ts.
 */
const EventSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true }, // mis. "kunjungan", "buka:kuis", "kuis-selesai"
  day: { type: String, required: true }, // YYYY-MM-DD (WIB)
  count: { type: Number, default: 0 },
  lastAt: Date,
});
EventSchema.index({ userId: 1, name: 1, day: 1 }, { unique: true });
EventSchema.index({ name: 1, day: 1 });
EventSchema.index({ day: 1 });
EventSchema.index({ lastAt: -1 }); // umpan "Aktivitas" di /admin

export const Event: Model<InferSchemaType<typeof EventSchema>> = models.Event || model("Event", EventSchema);
