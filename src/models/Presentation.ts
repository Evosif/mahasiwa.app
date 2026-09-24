import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const PresentationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    materialId: { type: Schema.Types.ObjectId, ref: "Material" },
    title: String,
    topic: String,
    theme: { type: String, default: "biru" },
    slides: [{ title: String, bullets: [String], notes: String, _id: false }],
  },
  { timestamps: true },
);

export const Presentation: Model<InferSchemaType<typeof PresentationSchema>> =
  models.Presentation || model("Presentation", PresentationSchema);
