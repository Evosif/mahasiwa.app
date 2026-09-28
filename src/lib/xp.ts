import "server-only";
import { Types, type Collection } from "mongoose";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";

export const XP = {
  upload: 10,
  examPrediction: 10,
  quizPerCorrect: 5,
  flashcardReview: 1,
  chapter: 2, // selesai membaca satu bab (sekali per bab)
  explain: 3, // "Jelaskan dengan kata-katamu" dengan nilai ≥ 60 (sekali per bab)
  essay: 5, // menjawab prediksi soal dengan nilai ≥ 60 (sekali per soal)
  duelWin: 15, // Duel 1vs1 (maks. DAILY_DUEL_XP duel per hari)
  duelDraw: 8,
  duelPlay: 5, // kalah tetap dapat XP karena sudah berlatih
} as const;

/** Duel selesai per hari yang memberi XP (supaya tidak digiling dengan akun kedua). */
export const DAILY_DUEL_XP = 5;

const TITLES: [number, string][] = [
  [1, "Pemula"],
  [2, "Pelajar Rajin"],
  [4, "Pelajar Konsisten"],
  [6, "Pejuang Ilmu"],
  [9, "Cendekia"],
  [13, "Maestro"],
];

export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const curr = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  const title = [...TITLES].reverse().find(([min]) => level >= min)?.[1] ?? "Pemula";
  return { level, title, progress: (xp - curr) / (next - curr), current: xp - curr, needed: next - curr, next };
}

export function todayWIB(offsetDays = 0) {
  const d = new Date(Date.now() + 7 * 3600000 - offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

/** Maksimal dokumen per hari (materi / prediksi) yang memberi XP, supaya XP tidak bisa "digiling" dengan upload berulang. */
export const DAILY_XP_DOCS = 5;

/**
 * XP untuk hasil AI (materi, prediksi): hanya setelah AI berhasil, sekali per dokumen (tanda `xpAwardedAt`),
 * dan maksimal DAILY_XP_DOCS dokumen per hari. Memakai driver langsung agar tanda tetap tersimpan
 * walau schema Mongoose di server dev masih versi lama.
 */
export async function awardXpOnce(collection: Collection, docId: unknown, userId: string, amount: number) {
  const since = new Date(`${todayWIB()}T00:00:00+07:00`);
  const today = await collection.countDocuments({ userId: new Types.ObjectId(userId), xpAwardedAt: { $gte: since } });
  if (today >= DAILY_XP_DOCS) return false;
  const res = await collection.updateOne({ _id: docId, xpAwardedAt: { $exists: false } } as never, { $set: { xpAwardedAt: new Date() } });
  if (res.modifiedCount !== 1) return false;
  await awardXp(userId, amount);
  return true;
}

/** Tambah XP, perbarui streak harian, dan catat aktivitas hari ini. */
export async function awardXp(userId: string, amount: number) {
  const user = await User.findById(userId);
  if (!user) return;
  const today = todayWIB();
  if (user.lastActiveDate !== today) {
    user.streak = user.lastActiveDate === todayWIB(1) ? user.streak + 1 : 1;
    user.lastActiveDate = today;
    user.dailyXp = 0;
  }
  user.xp += amount;
  user.dailyXp += amount;
  await user.save();
  await Activity.updateOne({ userId: new Types.ObjectId(userId), date: today }, { $inc: { xp: amount } }, { upsert: true });
}

/** Streak yang masih "hidup": 0 bila kemarin & hari ini tidak aktif. */
export function liveStreak(user: { streak: number; lastActiveDate?: string | null }) {
  return user.lastActiveDate === todayWIB() || user.lastActiveDate === todayWIB(1) ? user.streak : 0;
}
