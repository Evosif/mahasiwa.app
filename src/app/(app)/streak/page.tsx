import { BookOpen, Flame, Target, Trophy, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, todayWIB } from "@/lib/xp";
import { dailyXpGoal } from "@/lib/onboarding";
import { cn } from "@/lib/utils";
import { IconChip } from "@/components/ui";
import { Activity } from "@/models/Activity";
import { Flashcard } from "@/models/Flashcard";
import { QuizAttempt } from "@/models/Quiz";

export const metadata = { title: "Streak & Aktivitas" };

const WEEKS = 53;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const panel = "rounded-3xl border border-line bg-card";

export default async function StreakPage() {
  const user = await requireUser();
  const today = todayWIB();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = Senin
  const totalDays = WEEKS * 7 - (6 - dow);
  const days = Array.from({ length: totalDays }, (_, i) => todayWIB(totalDays - 1 - i));

  const [acts, reviewed, passed] = await Promise.all([
    Activity.find({ userId: user._id }).select("date xp").lean(),
    Flashcard.countDocuments({ userId: user._id, $expr: { $gt: ["$updatedAt", { $add: ["$createdAt", 1000] }] } }),
    QuizAttempt.countDocuments({ userId: user._id, total: { $gt: 0 }, $expr: { $gte: [{ $multiply: ["$score", 10] }, { $multiply: ["$total", 7] }] } }),
  ]);
  const xpByDay = new Map(acts.map((a) => [a.date, a.xp ?? 0]));
  if (user.lastActiveDate === today && !xpByDay.has(today)) xpByDay.set(today, user.dailyXp);

  // Rekor streak dari riwayat aktivitas
  const active = [...xpByDay.entries()].filter(([, x]) => x > 0).map(([d]) => d).sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const d of active) {
    const expected = prev ? new Date(new Date(prev + "T00:00:00Z").getTime() + 86400000).toISOString().slice(0, 10) : "";
    run = d === expected ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  const streak = liveStreak(user);
  best = Math.max(best, streak);
  const lvl = levelFromXp(user.xp);
  const doneToday = (xpByDay.get(today) ?? 0) > 0;

  const goal = dailyXpGoal(user.preferences?.dailyMinutes);
  const level = (xp: number) => (xp <= 0 ? 0 : xp < goal / 3 ? 1 : xp < (goal * 2) / 3 ? 2 : xp < goal ? 3 : 4);
  const shade = ["bg-raised", "bg-primary/25", "bg-primary/50", "bg-primary/75", "bg-primary"];

  const weeks: string[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

  const stats = [
    { label: "Streak Terpanjang", value: best, unit: "hari", icon: Trophy, tone: "sun" as const },
    { label: "Total XP", value: user.xp, icon: Zap, tone: "success" as const },
    { label: "Flashcard Direview", value: reviewed, icon: BookOpen, tone: "primary" as const },
    { label: "Kuis Lulus", value: passed, icon: Target, tone: "info" as const },
  ];

  return (
    <div className="mx-auto max-w-[920px]">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">Streak & Aktivitas</h1>
          <p className="mt-1.5 text-muted">Pantau konsistensi belajarmu</p>
        </div>
        <div className={`${panel} hidden items-center gap-3 py-3 pl-3 pr-6 sm:flex`}>
          <IconChip tone={doneToday ? "primary" : "muted"}>
            <Flame className="size-5" />
          </IconChip>
          <div>
            <p className="text-xl font-bold leading-none">{streak}</p>
            <p className="mt-1 text-sm text-muted">hari berturut</p>
          </div>
        </div>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${panel} lift flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-3.5`}>
            <IconChip tone={s.tone}>
              <s.icon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="text-sm leading-snug text-muted sm:truncate">{s.label}</p>
              <p className="text-xl font-bold">
                {s.value}
                {s.unit && <span className="ml-1 text-base font-normal text-muted">{s.unit}</span>}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Level */}
      <div className={`${panel} mt-5 p-5 sm:p-6`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconChip tone="sun">
              <Trophy className="size-5" />
            </IconChip>
            <div>
              <p className="text-xl font-bold leading-tight">Level {lvl.level}</p>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{lvl.title}</p>
            </div>
          </div>
          <p className="text-sm font-semibold text-muted">
            {user.xp} / {lvl.next} XP
          </p>
        </div>
        <div className="mt-5 h-3 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-400" style={{ width: `${Math.max(2, Math.min(100, lvl.progress * 100))}%` }} />
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-muted">
            <Flame className="size-4 text-danger" /> <b className="text-ink">{streak}</b> hari
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            <Zap className="size-4 fill-sun text-sun" /> <b className="text-ink">{user.xp}</b> XP
          </span>
        </div>
      </div>

      {/* Kalender aktivitas */}
      <div className={`${panel} mt-5 p-5 sm:p-6`}>
        <h2 className="mb-5 text-xl font-bold">Aktivitas Setahun Terakhir</h2>
        {/* dir=rtl supaya scroll dimulai dari minggu terbaru */}
        <div dir="rtl" className="overflow-x-auto pb-2">
          <div dir="ltr" className="flex w-max gap-2 p-1">
            <div className="sticky left-0 z-10 grid grid-rows-7 gap-1 bg-card pr-1 pt-6 text-[11px] font-medium text-muted">
              {["S", "", "R", "", "J", "", "M"].map((d, i) => (
                <span key={i} className="flex h-3.5 items-center">
                  {d}
                </span>
              ))}
            </div>
            <div>
              <div className="mb-2 flex gap-1 text-[11px] font-medium text-muted">
                {weeks.map((w, i) => {
                  const m = new Date(w[0] + "T00:00:00Z").getUTCMonth();
                  const prevM = i ? new Date(weeks[i - 1][0] + "T00:00:00Z").getUTCMonth() : m;
                  return (
                    <span key={i} className="h-4 w-3.5 overflow-visible whitespace-nowrap">
                      {m !== prevM ? MONTHS[m] : ""}
                    </span>
                  );
                })}
              </div>
              <div className="flex gap-1">
                {weeks.map((w, i) => (
                  <div key={i} className="grid grid-rows-7 gap-1">
                    {w.map((d) => {
                      const xp = xpByDay.get(d) ?? 0;
                      return (
                        <span
                          key={d}
                          title={`${d}: ${xp} XP`}
                          className={cn("size-3.5 rounded-[4px]", shade[level(xp)], d === today && "ring-2 ring-primary ring-offset-1 ring-offset-card")}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-sm text-muted">
          Kurang {shade.map((c) => <span key={c} className={cn("size-3.5 rounded-[4px]", c)} />)} Lebih
        </div>
      </div>
    </div>
  );
}
