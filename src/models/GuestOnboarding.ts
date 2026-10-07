import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Satu tamu yang membuka kenalan (/onboarding) sebelum punya akun, dari detak `POST /api/onboarding/track`.
 * `gid` = kode acak anonim di perangkat tamu. `stepAt` = kapan tiap layar PERTAMA kali dicapai (kunci = StepKey),
 * `answers` = jawaban terakhir (bentuknya sama dengan `Answers` di onboarding-draft.ts). Setelah tamu daftar/masuk,
 * `linked` + `userId` + `outcome` diisi oleh `POST /api/onboarding`. Yang tidak pernah punya akun dihapus otomatis
 * setelah 90 hari (indeks TTL; sebelumnya 1 tahun, dipersingkat 2026-10-08); data ikut terhapus saat akun tertaut
 * dihapus (`deleteAccount`). Indeks TTL lama yang masa berlakunya beda ditukar otomatis oleh `maintenance.ts`.
 */
const GuestOnboardingSchema = new Schema({
  gid: { type: String, required: true, unique: true },
  day: { type: String, required: true }, // YYYY-MM-DD (WIB) saat pertama kali membuka
  startedAt: { type: Date, required: true },
  lastAt: { type: Date, required: true },
  visits: { type: Number, default: 0 }, // berapa kali membuka (jeda > 30 menit = kunjungan baru)
  step: { type: String, default: "welcome" }, // layar terakhir yang dibuka
  stepAt: { type: Schema.Types.Mixed, default: {} },
  answers: { type: Schema.Types.Mixed, default: {} },
  // Asal kunjungan (dicatat sekali, saat pertama)
  source: { type: String, default: "langsung" }, // instagram | tiktok | whatsapp | google | situs | langsung | ...
  inApp: { type: String, default: "" }, // browser di dalam aplikasi (instagram | tiktok | facebook | ...)
  referrer: { type: String, default: "" },
  landing: { type: String, default: "" },
  utm: { type: Schema.Types.Mixed, default: {} }, // { source, medium, campaign }
  device: { type: String, default: "hp" }, // hp | tablet | desktop
  standalone: { type: Boolean, default: false },
  lang: { type: String, default: "" },
  // Layar buat akun
  accountAttempts: { type: Number, default: 0 },
  accountErrors: { type: [String], default: [] }, // 5 pesan galat terakhir
  // Hasil
  linked: { type: Boolean, default: false },
  outcome: { type: String, default: "" }, // daftar (akun baru memakai jawaban ini) | masuk (akun lama, jawaban dibuang)
  userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
  linkedAt: { type: Date, default: null },
});
GuestOnboardingSchema.index({ startedAt: -1 });
GuestOnboardingSchema.index({ userId: 1 });
/** Retensi catatan tamu yang tidak pernah jadi akun (hari). */
export const GUEST_TTL_DAYS = 90;
GuestOnboardingSchema.index({ lastAt: 1 }, { expireAfterSeconds: GUEST_TTL_DAYS * 24 * 3600, partialFilterExpression: { linked: false } });

export const GuestOnboarding: Model<InferSchemaType<typeof GuestOnboardingSchema>> =
  models.GuestOnboarding || model("GuestOnboarding", GuestOnboardingSchema);
