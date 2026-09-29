import mongoose, { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Laporan pengguna tentang isi AI yang salah/membingungkan ("Laporkan kesalahan" di catatan bab & soal, "Laporkan soal" Duel Ranked yang sudah dihapus).
 * Dibaca pemilik di /admin untuk memperbaiki prompt; untuk catatan bab bisa langsung diperbaiki AI.
 */
const ReportSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", default: null },
    questionId: { type: Schema.Types.ObjectId, default: null }, // soal bank Duel Ranked (kind "duel", data lama)
    kind: { type: String, enum: ["catatan", "soal", "duel"], required: true },
    ref: { type: Number, default: 0 }, // nomor bab / soal (mulai 0)
    category: { type: String, default: "lainnya" }, // salah-fakta | membingungkan | kurang-lengkap | lainnya
    message: { type: String, default: "" },
    fixRequested: { type: Boolean, default: false },
    resolvedAt: { type: Date, default: null }, // ditandai selesai oleh admin (/admin/laporan)
    resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
ReportSchema.index({ createdAt: -1 });
ReportSchema.index({ resolvedAt: 1, createdAt: -1 });

// Pengembangan: model lama di cache Mongoose memakai schema sebelum diubah; ganti supaya tidak perlu restart server
if (process.env.NODE_ENV !== "production" && models.Report) mongoose.deleteModel("Report");
export const Report: Model<InferSchemaType<typeof ReportSchema>> = models.Report || model("Report", ReportSchema);
