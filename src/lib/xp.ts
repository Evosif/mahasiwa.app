import "server-only";
import { Types, type Collection } from "mongoose";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { startOfDayWIB, todayWIB } from "./date";
import { ON_BOARD } from "./moderation";
import { dailyXpGoal } from "./onboarding";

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
 * Pelindung streak (seperti "streak freeze"): didapat 1 setiap streak mencapai kelipatan FREEZE_EVERY hari, disimpan
 * maksimal MAX_FREEZES. Bila pengguna absen, pelindung dipakai otomatis (satu per hari yang terlewat) saat ia kembali,
 * sehingga streak tidak putus. Hari yang dilindungi dicatat di `User.frozenDays` (tampil di kalender Streak).
 */
export const MAX_FREEZES = 2;
export const FREEZE_EVERY = 7;

type StreakState = { streak?: number | null; lastActiveDate?: string | null; dailyXp?: number | null; streakFreezes?: number | null };

/** Keadaan setelah mendapat `amount` XP hari ini (aturan yang sama dengan pipeline di `awardXp`). */
export function nextDayState(before: StreakState, amount: number, today = todayWIB(), yesterday = todayWIB(1)) {
  const sameDay = before.lastActiveDate === today;
  const next = before.lastActiveDate === yesterday;
  const streak = sameDay ? (before.streak ?? 0) : next ? (before.streak ?? 0) + 1 : 1;
  const freezeEarned = next && streak % FREEZE_EVERY === 0 && (before.streakFreezes ?? 0) < MAX_FREEZES;
  const dailyXp = sameDay ? (before.dailyXp ?? 0) + amount : amount;
  return { streak, dailyXp, freezeEarned };
}

/** Hari yang terlewat (tidak aktif) di antara hari aktif terakhir dan hari ini; 0 bila aktif hari ini/kemarin. */
export function missedDays(lastActiveDate: string | null | undefined, today = todayWIB()) {
  if (!lastActiveDate) return Infinity;
  const gap = Math.round((Date.parse(today) - Date.parse(lastActiveDate)) / 86_400_000);
  return Number.isFinite(gap) ? Math.max(0, gap - 1) : Infinity;
}

/**
 * Pakai pelindung streak bila pengguna absen ≤ jumlah pelindungnya: hari terakhir aktif digeser ke kemarin (streak
 * tetap, belum bertambah), pelindung berkurang, dan hari yang dilindungi dicatat. Atomik: hanya berlaku bila datanya
 * belum berubah. Mengubah `user` di tempat supaya halaman yang sedang dirender langsung memakai nilai barunya.
 * Mengembalikan jumlah pelindung yang dipakai.
 */
export async function applyStreakFreeze(user: { _id: unknown } & StreakState & { frozenDays?: string[] | null }) {
  const missed = missedDays(user.lastActiveDate);
  const freezes = user.streakFreezes ?? 0;
  if (!user.streak || missed < 1 || missed > freezes) return 0;
  const days = Array.from({ length: missed }, (_, i) => todayWIB(missed - i));
  const res = await User.collection.updateOne(
    { _id: user._id as Types.ObjectId, lastActiveDate: user.lastActiveDate, streakFreezes: { $gte: missed } },
    {
      $set: { lastActiveDate: todayWIB(1), dailyXp: 0 },
      $inc: { streakFreezes: -missed },
      $push: { frozenDays: { $each: days, $slice: -120 } },
    } as never,
  );
  if (res.modifiedCount !== 1) return 0;
  user.lastActiveDate = todayWIB(1);
  user.dailyXp = 0;
  user.streakFreezes = freezes - missed;
  user.frozenDays = [...(user.frozenDays ?? []), ...days].slice(-120);
  return missed;
}

/** Hasil pemberian XP untuk ditampilkan di layar hasil (target harian, streak, pelindung baru). */
export type XpStatus = { dailyXp: number; goal: number; goalReached: boolean; reachedNow: boolean; streak: number; freezeEarned: boolean };

/**
 * Tambah XP, perbarui streak harian (dan pelindung streak), lalu catat aktivitas hari ini. Satu update atomik (pipeline,
 * lewat driver) supaya dua pemberian XP yang bersamaan (mis. bab selesai + soal ujian dinilai) tidak saling menimpa.
 */
export async function awardXp(userId: string, amount: number): Promise<XpStatus | null> {
  const _id = new Types.ObjectId(userId);
  // Pengguna yang absen lalu langsung mendapat XP (tanpa membuka halaman dulu) tetap terlindungi.
  const current = await User.collection.findOne(
    { _id },
    { projection: { streak: 1, lastActiveDate: 1, dailyXp: 1, streakFreezes: 1, frozenDays: 1 } },
  );
  if (!current) return null;
  await applyStreakFreeze(current as never);

  const today = todayWIB();
  const sameDay = { $eq: ["$lastActiveDate", today] };
  const next = { $eq: ["$lastActiveDate", todayWIB(1)] };
  const nextStreak = { $add: [{ $ifNull: ["$streak", 0] }, 1] };
  const before = await User.collection.findOneAndUpdate(
    { _id },
    [
      {
        // Semua ekspresi dihitung dari dokumen sebelum diubah (lastActiveDate lama); sama dengan `nextDayState`
        $set: {
          streak: { $cond: [sameDay, { $ifNull: ["$streak", 0] }, { $cond: [next, nextStreak, 1] }] },
          streakFreezes: {
            $cond: [
              { $and: [next, { $eq: [{ $mod: [nextStreak, FREEZE_EVERY] }, 0] }] },
              { $min: [MAX_FREEZES, { $add: [{ $ifNull: ["$streakFreezes", 0] }, 1] }] },
              { $ifNull: ["$streakFreezes", 0] },
            ],
          },
          dailyXp: { $cond: [sameDay, { $add: [{ $ifNull: ["$dailyXp", 0] }, amount] }, amount] },
          xp: { $add: [{ $ifNull: ["$xp", 0] }, amount] },
          lastActiveDate: today,
        },
      },
    ],
    { returnDocument: "before", projection: { streak: 1, lastActiveDate: 1, dailyXp: 1, streakFreezes: 1, "preferences.dailyMinutes": 1 } },
  );
  if (!before) return null;
  const filter = { userId: _id, date: today };
  try {
    await Activity.updateOne(filter, { $inc: { xp: amount } }, { upsert: true });
  } catch (err) {
    // Dua XP pertama di hari yang sama bersamaan: yang kalah upsert dapat E11000, cukup increment ulang.
    if ((err as { code?: number })?.code !== 11000) throw err;
    await Activity.updateOne(filter, { $inc: { xp: amount } });
  }
  const after = nextDayState(before as StreakState, amount, today);
  const goal = dailyXpGoal((before as { preferences?: { dailyMinutes?: number } }).preferences?.dailyMinutes);
  return {
    dailyXp: after.dailyXp,
    goal,
    goalReached: after.dailyXp >= goal,
    reachedNow: after.dailyXp >= goal && after.dailyXp - amount < goal,
    streak: after.streak,
    freezeEarned: after.freezeEarned,
  };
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
