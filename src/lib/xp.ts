import "server-only";
import { Types } from "mongoose";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";

export const XP = {
  upload: 10,
  quizPerCorrect: 5,
  flashcardReview: 1,
  presentation: 10,
  tugas: 5,
  vocab: 1,
  essay: 15,
  speaking: 15,
  lessonPlan: 5,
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

export function todayWIB(offsetDays = 0) {
  const d = new Date(Date.now() + 7 * 3600000 - offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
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
