import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const PreferencesSchema = new Schema(
  {
    level: String, // jenjang: sma | s1 | s2 | ...
    field: String, // bidang studi
    goals: [String],
    dailyMinutes: { type: Number, default: 20 },
    studyTime: String, // pagi | siang | sore | malam | larut
    styles: [String], // gaya penjelasan
    tone: { type: String, default: "santai" }, // santai | formal
  },
  { _id: false },
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    university: { type: String, default: "" },
    universityCode: { type: String, default: "" },
    major: { type: String, default: "" },
    onboarded: { type: Boolean, default: false },
    preferences: { type: PreferencesSchema, default: () => ({}) },
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: "" }, // YYYY-MM-DD (WIB)
    dailyXp: { type: Number, default: 0 }, // XP yang didapat pada lastActiveDate
    avatar: { type: Buffer, select: false }, // foto profil (JPEG kecil)
    avatarType: { type: String, select: false },
    avatarAt: { type: Number, default: 0 }, // versi foto untuk cache-busting; 0 = tidak ada
  },
  { timestamps: true },
);

export const User: Model<InferSchemaType<typeof UserSchema>> = models.User || model("User", UserSchema);
