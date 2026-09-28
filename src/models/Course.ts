import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Mata kuliah milik pengguna. Materi terhubung lewat nama (`Material.subject`). */
const CourseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    // Ujian terdekat mata kuliah ini (hitung mundur di Dashboard & Rencana Hari Ini). Disimpan tengah malam WIB.
    examDate: Date,
    examLabel: String, // UTS | UAS | Kuis | Ujian
  },
  { timestamps: true },
);
CourseSchema.index({ userId: 1, name: 1 }, { unique: true });

export const Course: Model<InferSchemaType<typeof CourseSchema>> = models.Course || model("Course", CourseSchema);
