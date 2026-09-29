import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Riwayat tindakan admin (blokir, paksa keluar, catatan, laporan selesai, …) untuk /admin/log & detail pengguna. */
const AdminLogSchema = new Schema(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true }, // lihat ACTION_LABEL di src/lib/moderation.ts
    targetId: { type: Schema.Types.ObjectId, ref: "User", default: null }, // pengguna yang dikenai tindakan
    detail: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
AdminLogSchema.index({ createdAt: -1 });
AdminLogSchema.index({ targetId: 1, createdAt: -1 });

export const AdminLog: Model<InferSchemaType<typeof AdminLogSchema>> = models.AdminLog || model("AdminLog", AdminLogSchema);
