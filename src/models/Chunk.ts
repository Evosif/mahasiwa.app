import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ChunkSchema = new Schema({
  materialId: { type: Schema.Types.ObjectId, ref: "Material", required: true, index: true },
  index: Number,
  text: String,
});
ChunkSchema.index({ text: "text" }, { default_language: "none" });

export const Chunk: Model<InferSchemaType<typeof ChunkSchema>> = models.Chunk || model("Chunk", ChunkSchema);
