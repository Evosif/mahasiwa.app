import "server-only";
import { Types, type Collection } from "mongoose";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { startOfDayWIB, todayWIB } from "./date";

export const XP = {
  upload: 10,
  examPrediction: 10,
  quizPerCorrect: 5,
  flashcardReview: 1,
  chapter: 2, // selesai membaca satu bab (sekali per bab)
  explain: 3, // "Jelaskan dengan kata-katamu" dengan nilai ≥ 60 (sekali per bab)
  essay: 5, // menjawab prediksi soal dengan nilai ≥ 60 (sekali per soal)
} as const;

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

/** Maksimal dokumen per hari (materi / prediksi) yang memberi XP, supaya XP tidak bisa "digiling" dengan upload berulang. */
const DAILY_XP_DOCS = 5;

/**
 * XP untuk hasil AI (materi, prediksi): hanya setelah AI berhasil, sekali per dokumen (tanda `xpAwardedAt`),
 * dan maksimal DAILY_XP_DOCS dokumen per hari. Memakai driver langsung agar tanda tetap tersimpan
 * walau schema Mongoose di server dev masih versi lama.
 */
export async function awardXpOnce(collection: Collection, docId: unknown, userId: string, amount: number) {
  const today = await collection.countDocuments({ userId: new Types.ObjectId(userId), xpAwardedAt: { $gte: startOfDayWIB() } });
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

/** Rekor streak (hari berturut-turut terpanjang) dari daftar tanggal aktif YYYY-MM-DD. */
export function bestStreak(dates: Iterable<string>) {
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const date of [...new Set(dates)].sort()) {
    const time = Date.parse(date + "T00:00:00Z");
    run = prev && time - prev === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = time;
  }
  return best;
}

/** Streak yang masih "hidup": 0 bila kemarin & hari ini tidak aktif. */
export function liveStreak(user: { streak: number; lastActiveDate?: string | null }) {
  return user.lastActiveDate === todayWIB() || user.lastActiveDate === todayWIB(1) ? user.streak : 0;
}
