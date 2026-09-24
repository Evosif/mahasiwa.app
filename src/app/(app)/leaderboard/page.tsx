import Link from "next/link";
import { Crown, Flame } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, todayWIB } from "@/lib/xp";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui";
import { Avatar } from "@/components/Avatar";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";

export const metadata = { title: "Leaderboard" };
export const dynamic = "force-dynamic";

type Row = { id: string; name: string; campus: string; xp: number; level: number; streak: number; avatarAt: number };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireUser();
  const weekly = (await searchParams).p !== "semua";
  const meId = String(me._id);

  let rows: Row[];
  if (weekly) {
    const since = todayWIB(6);
    const agg = await Activity.aggregate<{ _id: unknown; xp: number }>([
      { $match: { date: { $gte: since } } },
      { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
      { $match: { xp: { $gt: 0 } } },
      { $sort: { xp: -1 } },
      { $limit: 50 },
    ]);
    const users = await User.find({ _id: { $in: agg.map((a) => a._id) } }).select("name university xp streak lastActiveDate avatarAt").lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    rows = agg
      .map((a) => {
        const u = byId.get(String(a._id));
        return u ? { id: String(u._id), name: u.name, campus: u.university ?? "", xp: a.xp, level: levelFromXp(u.xp).level, streak: liveStreak(u), avatarAt: u.avatarAt ?? 0 } : null;
      })
      .filter((r): r is Row => r !== null);
  } else {
    const users = await User.find({ onboarded: true }).sort({ xp: -1, createdAt: 1 }).limit(50).select("name university xp streak lastActiveDate avatarAt").lean();
    rows = users.map((u) => ({ id: String(u._id), name: u.name, campus: u.university ?? "", xp: u.xp, level: levelFromXp(u.xp).level, streak: liveStreak(u), avatarAt: u.avatarAt ?? 0 }));
  }

  const myIndex = rows.findIndex((r) => r.id === meId);
  const podium = [rows[1], rows[0], rows[2]];
  const medal = ["bg-slate-300 text-slate-800", "bg-amber-400 text-amber-950", "bg-orange-300 text-orange-950"];
  const height = ["h-24", "h-32", "h-20"];
  const place = [2, 1, 3];

  return (
    <>
      <PageHeader title="Leaderboard" description="Kumpulkan XP dari upload materi, kuis, dan review kartu. Peringkat mingguan direset setiap 7 hari." />

      <div className="mb-6 flex w-fit rounded-full border border-line bg-card p-1">
        {[
          { k: true, label: "Minggu ini", href: "/leaderboard" },
          { k: false, label: "Sepanjang waktu", href: "/leaderboard?p=semua" },
        ].map((t) => (
          <Link key={t.label} href={t.href} className={cn("rounded-full px-5 py-2 text-sm font-semibold transition", weekly === t.k ? "bg-primary text-on-primary" : "text-muted hover:text-ink")}>
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-12 text-center text-muted">Belum ada yang mengumpulkan XP minggu ini. Jadilah yang pertama!</div>
      ) : (
        <>
          {/* Podium */}
          <div className="mb-6 grid grid-cols-3 items-end gap-3 sm:gap-5">
            {podium.map((r, i) =>
              r ? (
                <div key={r.id} className="flex flex-col items-center text-center">
                  {place[i] === 1 && <Crown className="mb-1 size-7 text-amber-400" />}
                  <Avatar id={r.id} name={r.name} v={r.avatarAt} className={cn("size-14 text-xl sm:size-16", medal[i], r.id === meId && "ring-4 ring-primary")} />
                  <p className="mt-2 w-full truncate text-sm font-bold">{r.name}</p>
                  <p className="text-xs text-muted">{r.xp} XP</p>
                  <div className={cn("mt-3 flex w-full items-start justify-center rounded-t-2xl border border-b-0 border-line bg-card pt-3 text-2xl font-bold", height[i])}>
                    {place[i]}
                  </div>
                </div>
              ) : (
                <div key={i} />
              ),
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-card">
            {rows.map((r, i) => (
              <div key={r.id} className={cn("flex items-center gap-4 px-4 py-3.5 sm:px-5", i && "border-t border-line", r.id === meId && "bg-primary-soft")}>
                <span className={cn("w-7 text-center font-bold", i < 3 ? "text-primary" : "text-muted")}>{i + 1}</span>
                <Avatar id={r.id} name={r.name} v={r.avatarAt} className="size-10 bg-raised" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {r.name}
                    {r.id === meId && <span className="ml-1.5 text-xs font-medium text-primary">(kamu)</span>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    Level {r.level}
                    {r.campus ? ` · ${r.campus}` : ""}
                  </p>
                </div>
                <span className="hidden items-center gap-1 text-sm text-muted sm:flex">
                  <Flame className="size-4 text-primary" /> {r.streak}
                </span>
                <span className="w-20 text-right font-bold">{r.xp} XP</span>
              </div>
            ))}
          </div>
          {myIndex === -1 && (
            <p className="mt-4 text-center text-sm text-muted">
              Kamu belum masuk daftar {weekly ? "minggu ini" : ""}. Kerjakan kuis atau review kartu untuk mengumpulkan XP!
            </p>
          )}
        </>
      )}
    </>
  );
}
