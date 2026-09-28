import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Laporan pengguna tentang isi AI yang salah/membingungkan ("Laporkan kesalahan" di catatan bab & soal).
 * Dibaca pemilik di /admin untuk memperbaiki prompt; untuk catatan bab bisa langsung diperbaiki AI.
 */
const ReportSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true },
    kind: { type: String, enum: ["catatan", "soal"], required: true },
    ref: { type: Number, default: 0 }, // nomor bab / soal (mulai 0)
    category: { type: String, default: "lainnya" }, // salah-fakta | membingungkan | kurang-lengkap | lainnya
    message: { type: String, default: "" },
    fixRequested: { type: Boolean, default: false },
  },
  { timestamps: true },
);
ReportSchema.index({ createdAt: -1 });

export const Report: Model<InferSchemaType<typeof ReportSchema>> = models.Report || model("Report", ReportSchema);
