import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const MaterialSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    subject: { type: String, default: "" },
    fileName: String,
    filePath: String,
    mimeType: String,
    size: Number,
    text: { type: String, default: "" },
    status: { type: String, enum: ["processing", "ready", "error"], default: "processing" },
    error: String,
    summary: { type: String, default: "" },
    keyTerms: [{ term: String, definition: String, _id: false }],
    predictions: [{ question: String, type: { type: String }, answer: String, reason: String, _id: false }],
  },
  { timestamps: true },
);

export const Material: Model<InferSchemaType<typeof MaterialSchema>> =
  models.Material || model("Material", MaterialSchema);
