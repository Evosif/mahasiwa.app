import "server-only";
import { Types } from "mongoose";
import { Duel, type DuelDoc } from "@/models/Duel";
import { User } from "@/models/User";
import { campusByCode, campusShortName, resolveCampus } from "./campuses";
import { DUEL_EXPIRE_HOURS, DUEL_GRACE_MS, DUEL_SECONDS, duelPoints } from "./duel-rules";
import { memo } from "./memo";
import { track } from "./track";
import { DAILY_DUEL_XP, XP, awardXp, todayWIB } from "./xp";

type Player = DuelDoc["players"][number];
export type CampusView = { name: string; short: string; domain?: string };
export type Person = { id: string; name: string; avatarAt: number; campus: CampusView | null };
export type PlayerView = Person & { pos: number; score: number; finished: boolean; playing: boolean; xp: number };
export type ReviewItem = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  chapter?: number;
  mine: { answer: number; points: number } | null;
  theirs: { answer: number; points: number } | null;
};
export type DuelView = {
  id: string;
  title: string;
  chapterLabel: string;
  count: number;
  seconds: number;
  status: "active" | "done" | "expired" | "cancelled";
  open: boolean;
  expiresAt: string;
  /** player = ikut bermain; invited = ditantang langsung & belum bergabung; guest = boleh bergabung; full = penonton */
  role: "player" | "invited" | "guest" | "full";
  me: number; // indeks di `players`, -1 bila bukan pemain
  creator: boolean;
  players: PlayerView[];
  invited: Person | null;
  winnerId: string | null;
  review: ReviewItem[] | null; // setelah aku selesai menjawab semua soal
  materialId: string | null; // hanya untuk pemilik materi (tautan "Baca Bab n")
};

const id = (v: unknown) => String(v);
const same = (a: unknown, b: unknown) => a != null && b != null && String(a) === String(b);
const campusView = (code?: string | null, name?: string | null): CampusView | null => {
  const c = resolveCampus(code, name);
  return c ? { name: c.name, short: campusShortName(c), domain: c.domain } : null;
};

export function playerIndex(d: Pick<DuelDoc, "players">, userId: string) {
  return d.players.findIndex((p) => same(p.userId, userId));
}

/** Nama, foto, dan kampus terkini beberapa pengguna sekaligus. */
export async function people(ids: unknown[]): Promise<Map<string, Person>> {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  const users = unique.length ? await User.find({ _id: { $in: unique } }).select("name avatarAt university universityCode").lean() : [];
  return new Map(
    users.map((u) => [id(u._id), { id: id(u._id), name: u.name, avatarAt: u.avatarAt ?? 0, campus: campusView(u.universityCode, u.university) }]),
  );
}

const unknownPerson = (uid: unknown): Person => ({ id: id(uid), name: "Mahasiswa", avatarAt: 0, campus: null });

function playerView(p: Player, who: Map<string, Person>, count: number): PlayerView {
  const finished = (p.pos ?? 0) >= count;
  const recent = !!p.qAt && Date.now() - new Date(p.qAt).getTime() < (DUEL_SECONDS + 15) * 1000;
  return {
    ...(who.get(id(p.userId)) ?? unknownPerson(p.userId)),
    pos: p.pos ?? 0,
    score: p.score ?? 0,
    finished,
    playing: !finished && recent,
    xp: p.xp ?? 0,
  };
}

export const expiresAt = (d: { createdAt?: Date | string | null }) =>
  new Date(new Date(d.createdAt ?? Date.now()).getTime() + DUEL_EXPIRE_HOURS * 3600_000);

/** Keadaan duel dari sudut pandang `meId` (aman dikirim ke klien: kunci jawaban hanya setelah aku selesai). */
export async function duelView(d: DuelDoc, meId: string, materialOwner = false): Promise<DuelView> {
  const count = d.count ?? d.questions.length;
  const me = playerIndex(d, meId);
  const who = await people([...d.players.map((p) => p.userId), d.opponentId]);
  const players = d.players.map((p) => playerView(p, who, count));
  const waiting = d.status === "active" && d.players.length < 2;
  const role: DuelView["role"] =
    me >= 0 ? "player" : waiting && same(d.opponentId, meId) ? "invited" : waiting && !d.opponentId ? "guest" : "full";
  const mine = me >= 0 ? d.players[me] : null;
  const theirs = me >= 0 ? d.players[1 - me] : null;
  const review =
    mine && (mine.pos ?? 0) >= count
      ? d.questions.map((q, i) => ({
          question: q.question ?? "",
          options: q.options ?? [],
          answerIndex: q.answerIndex ?? 0,
          explanation: q.explanation ?? "",
          chapter: typeof q.chapter === "number" ? q.chapter : undefined,
          mine: { answer: mine.answers?.[i] ?? -1, points: mine.points?.[i] ?? 0 },
          theirs: theirs && i < (theirs.pos ?? 0) ? { answer: theirs.answers?.[i] ?? -1, points: theirs.points?.[i] ?? 0 } : null,
        }))
      : null;
  return {
    id: id(d._id),
    title: d.title ?? "Materi",
    chapterLabel: d.chapterLabel ?? "Semua bab",
    count,
    seconds: DUEL_SECONDS,
    status: d.status as DuelView["status"],
    open: !!d.open,
    expiresAt: expiresAt(d).toISOString(),
    role,
    me,
    creator: same(d.creatorId, meId),
    players,
    invited: d.opponentId && d.players.length < 2 ? (who.get(id(d.opponentId)) ?? unknownPerson(d.opponentId)) : null,
    winnerId: d.status === "done" && d.winnerId ? id(d.winnerId) : null,
    review,
    materialId: materialOwner ? id(d.materialId) : null,
  };
}

/** Awal hari ini (WIB). */
const startOfToday = () => new Date(`${todayWIB()}T00:00:00+07:00`);

/**
 * Tutup duel: tentukan pemenang (skor lebih tinggi; sama = seri) lalu beri XP sekali. Hanya pemain yang sudah menjawab
 * minimal satu soal yang dapat XP, dan maksimal DAILY_DUEL_XP duel per hari.
 */
export async function finalize(duelId: unknown) {
  const d = await Duel.findById(duelId).lean();
  if (!d || d.status !== "active" || d.players.length < 2) return;
  const [a, b] = d.players;
  const winner = a.score === b.score ? null : a.score > b.score ? a : b;
  const res = await Duel.updateOne(
    { _id: d._id, status: "active" },
    { $set: { status: "done", winnerId: winner?.userId ?? null, winnerCampus: winner?.campusCode ?? "", finishedAt: new Date() } },
  );
  if (res.modifiedCount !== 1) return;
  for (const [k, p] of d.players.entries()) {
    if (!p.answers?.length) continue;
    track(p.userId, "duel-selesai");
    const rewarded = await Duel.countDocuments({
      status: "done",
      finishedAt: { $gte: startOfToday() },
      players: { $elemMatch: { userId: p.userId, xp: { $gt: 0 } } },
    });
    if (rewarded >= DAILY_DUEL_XP) continue;
    const amount = !winner ? XP.duelDraw : same(winner.userId, p.userId) ? XP.duelWin : XP.duelPlay;
    await Duel.updateOne({ _id: d._id }, { $set: { [`players.${k}.xp`]: amount } });
    await awardXp(id(p.userId), amount);
  }
}

/** Tantangan lewat dari 3 hari: tanpa lawan = kedaluwarsa; sudah dimainkan = ditutup dengan skor saat itu. */
async function settleExpired() {
  const cutoff = new Date(Date.now() - DUEL_EXPIRE_HOURS * 3600_000);
  await Duel.updateMany({ status: "active", createdAt: { $lt: cutoff }, "players.1": { $exists: false } }, { $set: { status: "expired" } });
  const stale = await Duel.find({ status: "active", createdAt: { $lt: cutoff } }).select("_id").limit(20).lean();
  for (const d of stale) await finalize(d._id);
}
export const settleDuels = () => memo("duel-settle", 60_000, settleExpired);

/** Soal yang sedang/akan dijawab pemain `k`; waktunya mulai dihitung saat pertama kali dikirim. */
export async function serveQuestion(duelId: string, k: number) {
  let d = await Duel.findById(duelId).lean();
  if (!d || d.status !== "active") return { closed: true as const };
  const count = d.count ?? d.questions.length;
  let p = d.players[k];
  if (p.pos >= count) return { done: true as const };
  if (p.qFor !== p.pos || !p.qAt) {
    await Duel.updateOne(
      { _id: d._id, [`players.${k}.pos`]: p.pos, [`players.${k}.qFor`]: p.qFor },
      { $set: { [`players.${k}.qFor`]: p.pos, [`players.${k}.qAt`]: new Date() } },
    );
    d = await Duel.findById(duelId).lean();
    if (!d) return { closed: true as const };
    p = d.players[k];
  }
  const q = d.questions[p.pos];
  const used = Date.now() - new Date(p.qAt ?? Date.now()).getTime();
  return { i: p.pos, question: q.question ?? "", options: q.options ?? [], remainingMs: Math.max(0, DUEL_SECONDS * 1000 - used) };
}

/** Jawab soal ke-`i` (pilihan -1 = habis waktu). Waktu dihitung dari catatan server, bukan dari klien. */
export async function answerQuestion(duelId: string, k: number, i: number, choice: number) {
  const d = await Duel.findById(duelId).lean();
  if (!d || d.status !== "active") return { error: "Duel sudah ditutup" };
  const count = d.count ?? d.questions.length;
  const p = d.players[k];
  if (i !== p.pos || p.qFor !== i || !p.qAt) return { error: "Soal ini sudah dijawab" };
  const q = d.questions[i];
  const elapsed = Date.now() - new Date(p.qAt).getTime();
  const timedOut = choice < 0 || elapsed > DUEL_SECONDS * 1000 + DUEL_GRACE_MS;
  const correct = !timedOut && choice === q.answerIndex;
  const points = duelPoints(correct, elapsed);
  const finished = i + 1 >= count;
  const res = await Duel.updateOne(
    { _id: d._id, status: "active", [`players.${k}.pos`]: i },
    {
      $set: {
        [`players.${k}.answers.${i}`]: timedOut ? -1 : choice,
        [`players.${k}.points.${i}`]: points,
        [`players.${k}.qFor`]: -1,
        ...(finished ? { [`players.${k}.finishedAt`]: new Date() } : {}),
      },
      $inc: { [`players.${k}.pos`]: 1, [`players.${k}.score`]: points },
    },
  );
  if (res.modifiedCount !== 1) return { error: "Soal ini sudah dijawab" };
  if (finished) {
    const after = await Duel.findById(duelId).select("players count").lean();
    if (after && after.players.length === 2 && after.players.every((x) => x.pos >= count)) await finalize(duelId);
  }
  return {
    correct,
    timedOut,
    points,
    score: (p.score ?? 0) + points,
    answerIndex: q.answerIndex ?? 0,
    explanation: q.explanation ?? "",
    finished,
  };
}

/* ---------------- Halaman /duel ---------------- */

export type DuelRow = {
  id: string;
  title: string;
  count: number;
  other: Person | null; // lawan (atau penantang untuk tantangan masuk/terbuka)
  myScore: number;
  otherScore: number;
  myPos: number;
  otherPos: number;
  result: "menang" | "kalah" | "seri" | null;
  at: string;
};

function toRow(d: DuelDoc, meId: string, who: Map<string, Person>): DuelRow {
  const k = playerIndex(d, meId);
  const mine = k >= 0 ? d.players[k] : null;
  const other = k >= 0 ? d.players[1 - k] : d.players[0];
  const otherId = other?.userId ?? (k === 0 ? d.opponentId : d.creatorId);
  const result = d.status !== "done" ? null : !d.winnerId ? "seri" : same(d.winnerId, meId) ? "menang" : "kalah";
  return {
    id: id(d._id),
    title: d.title ?? "Materi",
    count: d.count ?? 0,
    other: otherId ? (who.get(id(otherId)) ?? unknownPerson(otherId)) : null,
    myScore: mine?.score ?? 0,
    otherScore: other && other !== mine ? (other.score ?? 0) : 0,
    myPos: mine?.pos ?? 0,
    otherPos: other && other !== mine ? (other.pos ?? 0) : 0,
    result,
    at: new Date((d.finishedAt ?? d.updatedAt ?? d.createdAt) as Date).toISOString(),
  };
}

export async function duelLists(meId: string) {
  await settleDuels();
  const me = new Types.ObjectId(meId);
  const lite = "-questions";
  const [incoming, active, open, history] = await Promise.all([
    Duel.find({ status: "active", opponentId: me, "players.1": { $exists: false } }).sort({ createdAt: -1 }).limit(10).select(lite).lean(),
    Duel.find({ status: "active", "players.userId": me }).sort({ updatedAt: -1 }).limit(10).select(lite).lean(),
    Duel.find({ status: "active", open: true, opponentId: null, "players.1": { $exists: false }, creatorId: { $ne: me } })
      .sort({ createdAt: -1 })
      .limit(8)
      .select(lite)
      .lean(),
    Duel.find({ status: "done", "players.userId": me }).sort({ finishedAt: -1 }).limit(10).select(lite).lean(),
  ]);
  const all = [...incoming, ...active, ...open, ...history] as DuelDoc[];
  const who = await people(all.flatMap((d) => [d.creatorId, d.opponentId, ...d.players.map((p) => p.userId)]));
  const rows = (list: DuelDoc[]) => list.map((d) => toRow(d, meId, who));
  return { incoming: rows(incoming as DuelDoc[]), active: rows(active as DuelDoc[]), open: rows(open as DuelDoc[]), history: rows(history as DuelDoc[]) };
}

/** Tantangan langsung yang belum dijawab (untuk pengingat di Dashboard). */
export function incomingCount(meId: unknown) {
  return Duel.countDocuments({ status: "active", opponentId: new Types.ObjectId(String(meId)), "players.1": { $exists: false } });
}

export async function duelStats(meId: string) {
  const me = new Types.ObjectId(meId);
  const rows = await Duel.aggregate<{ _id: string; n: number }>([
    { $match: { status: "done", "players.userId": me } },
    { $group: { _id: { $cond: [{ $eq: ["$winnerId", null] }, "seri", { $cond: [{ $eq: ["$winnerId", me] }, "menang", "kalah"] }] }, n: { $sum: 1 } } },
  ]);
  const n = (k: string) => rows.find((r) => r._id === k)?.n ?? 0;
  const menang = n("menang"), kalah = n("kalah"), seri = n("seri");
  const total = menang + kalah + seri;
  return { menang, kalah, seri, total, rate: total ? Math.round((menang / total) * 100) : 0 };
}

export type CampusDuelRow = CampusView & { code: string; wins: number; rank: number };

/** Kemenangan duel antarkampus (lawan beda kampus) 7 hari terakhir, dikelompokkan per kampus pemenang. */
async function campusRanking(): Promise<CampusDuelRow[]> {
  const rows = await Duel.aggregate<{ _id: string; wins: number }>([
    { $match: { status: "done", finishedAt: { $gte: new Date(Date.now() - 7 * 86400_000) }, winnerCampus: { $ne: "" } } },
    { $match: { $expr: { $ne: [{ $arrayElemAt: ["$players.campusCode", 0] }, { $arrayElemAt: ["$players.campusCode", 1] }] } } },
    { $group: { _id: "$winnerCampus", wins: { $sum: 1 } } },
    { $sort: { wins: -1, _id: 1 } },
    { $limit: 50 },
  ]);
  return rows.flatMap((r) => {
    const c = campusByCode(r._id);
    return c ? [{ code: c.code, name: c.name, short: campusShortName(c), domain: c.domain, wins: r.wins }] : [];
  }).map((r, i) => ({ ...r, rank: i + 1 }));
}
export const campusDuelRanking = () => memo("duel-campus", 2 * 60_000, campusRanking);
