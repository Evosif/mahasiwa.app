import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { replaceChangedModel } from "./dev-model";

const PreferencesSchema = new Schema(
  {
    level: String, // jenjang: sma | s1 | s2 | ...
    semester: String, // awal | tengah | atas | akhir (hanya jenjang kuliah)
    program: String, // program studi/jurusan (teks bebas, opsional)
    field: String, // bidang studi
    goals: [String],
    dailyMinutes: { type: Number, default: 20 },
    studyTime: String, // pagi | siang | sore | malam | larut
    styles: [String], // gaya penjelasan
    tone: { type: String, default: "santai" }, // santai | formal
    examTypes: [String], // bentuk soal ujian di kampusnya (EXAM_TYPES)
    struggles: [String], // hal yang menghambat belajarnya (STRUGGLES)
    interests: [String], // minat di luar kuliah, untuk contoh sesekali (INTERESTS)
  },
  { _id: false },
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: "" }, // kosong = akun hanya masuk lewat Google (belum punya kata sandi)
    googleId: { type: String }, // "sub" akun Google yang ditautkan (src/lib/google-auth.ts); tak ada = belum tersambung
    university: { type: String, default: "" },
    universityCode: { type: String, default: "" },
    major: { type: String, default: "" },
    onboarded: { type: Boolean, default: false },
    boardOptOut: { type: Boolean, default: false }, // pilihan pengguna: tidak tampil di Leaderboard
    // Lupa kata sandi: hash token tautan reset (token aslinya hanya ada di tautan) + batas waktunya
    resetTokenHash: { type: String, select: false, default: null },
    resetTokenExpires: { type: Date, select: false, default: null },
    preferences: { type: PreferencesSchema, default: () => ({}) },
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: "" }, // YYYY-MM-DD (WIB)
    dailyXp: { type: Number, default: 0 }, // XP yang didapat pada lastActiveDate
    // Pelindung streak (src/lib/xp.ts: applyStreakFreeze): sisa pelindung (maks. 2) + hari yang pernah dilindungi
    streakFreezes: { type: Number, default: 0 },
    frozenDays: { type: [String], default: [] }, // YYYY-MM-DD (WIB), maks. 120 terakhir
    avatar: { type: Buffer, select: false }, // foto profil (JPEG kecil)
    avatarType: { type: String, select: false },
    avatarAt: { type: Number, default: 0 }, // versi foto untuk cache-busting; 0 = tidak ada
    // Moderasi oleh admin (/admin/pengguna/[id], src/lib/moderation.ts)
    bannedAt: { type: Date, default: null }, // diblokir sejak; null = tidak diblokir
    bannedUntil: { type: Date, default: null }, // null + bannedAt terisi = permanen
    banReason: { type: String, default: "" },
    hideFromBoard: { type: Boolean, default: false }, // disembunyikan dari leaderboard (mis. curang)
    sessionVersion: { type: Number, default: 0 }, // dinaikkan = semua sesi lama tidak berlaku ("paksa keluar")
    adminNote: { type: String, default: "" }, // catatan internal admin, tidak terlihat pengguna
    internal: { type: Boolean, default: false }, // akun uji/internal: dikecualikan dari analisa /admin (akun admin selalu)
  },
  { timestamps: true },
);

UserSchema.index({ googleId: 1 }, { unique: true, sparse: true });

// Pengembangan: ganti model di cache Mongoose hanya bila schema-nya berubah (lihat dev-model.ts)
replaceChangedModel("User", UserSchema);
export const User: Model<InferSchemaType<typeof UserSchema>> = models.User || model("User", UserSchema);
