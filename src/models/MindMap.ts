import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Mind map AI untuk satu bab materi (lihat chapterMindMap di src/lib/study/mind-map.ts). */
const MindMapSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true },
    chapter: { type: Number, required: true }, // nomor bab (mulai 0)
    // Sidik jari judul + isi bab saat peta dibuat; beda = catatan sudah diubah, peta perlu diperbarui
    hash: { type: String, required: true },
    tree: { type: Schema.Types.Mixed, required: true }, // MindNode (src/lib/mindmap.ts)
  },
  { timestamps: true },
);
MindMapSchema.index({ materialId: 1, chapter: 1 }, { unique: true });

export const MindMap: Model<InferSchemaType<typeof MindMapSchema>> = models.MindMap || model("MindMap", MindMapSchema);
