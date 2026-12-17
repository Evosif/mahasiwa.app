import "server-only";
import { Types, type Collection } from "mongoose";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { startOfDayWIB, todayWIB } from "./date";
import { ON_BOARD } from "./moderation";

export const XP = {
  upload: 10,
  examPrediction: 10,
  quizPerCorrect: 5,
  flashcardReview: 1,
  chapter: 2, // selesai membaca satu bab (sekali per bab)
  essay: 5, // menjawab prediksi soal dengan nilai ≥ 60 (sekali per soal)
} as const;

export { levelFromXp } from "./levels";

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

/**
 * Tambah XP, perbarui streak harian, dan catat aktivitas hari ini. Satu update atomik (pipeline, lewat driver) supaya
 * dua pemberian XP yang bersamaan (mis. bab selesai + soal ujian dinilai) tidak saling menimpa.
 */
export async function awardXp(userId: string, amount: number) {
  const today = todayWIB();
  const sameDay = { $eq: ["$lastActiveDate", today] };
  const res = await User.collection.updateOne({ _id: new Types.ObjectId(userId) }, [
    {
      // Semua ekspresi dihitung dari dokumen sebelum diubah (lastActiveDate lama)
      $set: {
        streak: {
          $cond: [sameDay, { $ifNull: ["$streak", 0] }, { $cond: [{ $eq: ["$lastActiveDate", todayWIB(1)] }, { $add: [{ $ifNull: ["$streak", 0] }, 1] }, 1] }],
        },
        dailyXp: { $cond: [sameDay, { $add: [{ $ifNull: ["$dailyXp", 0] }, amount] }, amount] },
        xp: { $add: [{ $ifNull: ["$xp", 0] }, amount] },
        lastActiveDate: today,
      },
    },
  ]);
  if (!res.matchedCount) return;
  const filter = { userId: new Types.ObjectId(userId), date: today };
  try {
    await Activity.updateOne(filter, { $inc: { xp: amount } }, { upsert: true });
  } catch (err) {
    // Dua XP pertama di hari yang sama bersamaan: yang kalah upsert dapat E11000, cukup increment ulang.
    if ((err as { code?: number })?.code !== 11000) throw err;
    await Activity.updateOne(filter, { $inc: { xp: amount } });
  }
}

/** Pengguna yang tampil di Leaderboard: sudah onboarding, tidak diblokir/disembunyikan, dan tidak memilih keluar. */
export const BOARD_USERS = { onboarded: true, ...ON_BOARD };

/**
 * Peringkat XP total dengan aturan yang sama seperti Leaderboard (dipakai Dashboard & Profil supaya angkanya sama).
 * `rank` kosong bila belum punya XP; `total` = jumlah mahasiswa di papan yang sudah punya XP.
 */
export async function xpRank(xp: number) {
  const [ahead, total] = await Promise.all([
    xp > 0 ? User.countDocuments({ ...BOARD_USERS, xp: { $gt: xp } }) : 0,
    User.countDocuments({ ...BOARD_USERS, xp: { $gt: 0 } }),
  ]);
  return { rank: xp > 0 ? ahead + 1 : undefined, total };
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
