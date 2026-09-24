import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** XP yang dikumpulkan per pengguna per hari (WIB) — dasar kalender streak & leaderboard mingguan. */
const ActivitySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  xp: { type: Number, default: 0 },
});
ActivitySchema.index({ userId: 1, date: 1 }, { unique: true });
ActivitySchema.index({ date: 1 });

export const Activity: Model<InferSchemaType<typeof ActivitySchema>> = models.Activity || model("Activity", ActivitySchema);
