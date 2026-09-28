import Link from "next/link";
import { BookOpen, CalendarClock, Flame, Layers, Plus, Swords, Trophy, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, todayWIB } from "@/lib/xp";
import { dailyXpGoal } from "@/lib/onboarding";
import { CountUp, IconChip } from "@/components/ui";
import { NewMaterialButton } from "@/components/NewMaterial";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { User } from "@/models/User";
import { MaterialGrid, type MaterialCard } from "./MaterialGrid";
import { TodayPlan } from "./TodayPlan";
import { todayPlan } from "@/lib/plan";
import { countdown, upcomingExams } from "@/lib/courses";
import { incomingCount } from "@/lib/duel";

export const metadata = { title: "Dashboard" };

function greeting() {
  const h = (new Date().getUTCHours() + 7) % 24;
  return h < 11 ? "Selamat Pagi" : h < 15 ? "Selamat Siang" : h < 18 ? "Selamat Sore" : "Selamat Malam";
}

function snippet(md: string) {
  return md
    .replace(/^#+\s.*$/gm, "")
    .replace(/[*_`>#|-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
}

export default async function Dashboard() {
  const user = await requireUser();
  const exams = await upcomingExams(user._id);
  const nextExam = exams[0] ?? null;
  const [materials, dueCards, higher, totalUsers, plan, duels] = await Promise.all([
    Material.find({ userId: user._id }).sort({ createdAt: -1 }).select("title subject status createdAt fileName mimeType youtube.videoId summary").lean(),
    Flashcard.countDocuments({ userId: user._id, kind: { $ne: "vocab" }, dueAt: { $lte: new Date() } }),
    User.countDocuments({ xp: { $gt: user.xp } }),
    User.countDocuments(),
    todayPlan(user._id, user.preferences?.dailyMinutes, nextExam),
    incomingCount(user._id),
  ]);

  const rank = higher + 1;
  const topPct = Math.max(1, Math.round((rank / Math.max(totalUsers, 1)) * 100));
  const streak = liveStreak(user);
  const goal = dailyXpGoal(user.preferences?.dailyMinutes);
  const activeToday = user.lastActiveDate === todayWIB();
  const todayXp = activeToday ? user.dailyXp : 0;
  const lvl = levelFromXp(user.xp);

  const stats = [
    { label: "Total Materi", value: materials.length, unit: "", icon: BookOpen, tone: "primary" as const, href: "/mata-kuliah" },
    { label: "Streak", value: streak, unit: "hari", icon: Flame, tone: "sun" as const, href: "/streak", flicker: streak > 0 && activeToday },
    { label: "Kartu Jatuh Tempo", value: dueCards, unit: "", icon: Layers, tone: "success" as const, href: "/flashcard" },
    { label: "Peringkat", value: rank, prefix: "#", unit: `top ${topPct}%`, icon: Trophy, tone: "info" as const, href: "/leaderboard" },
  ];

  const cards: MaterialCard[] = materials.map((m) => ({
    id: String(m._id),
    title: m.title,
    subject: m.subject || "",
    type: m.youtube?.videoId ? "YouTube" : !m.fileName ? "Teks" : m.mimeType?.startsWith("image/") ? "Foto" : "Dokumen",
    status: m.status,
    snippet: snippet(m.summary ?? ""),
    chapters: (m.summary?.match(/^##\s/gm) ?? []).length,
    createdAt: new Date(m.createdAt).toISOString(),
  }));

  return (
    <>
      <div className="fade-up mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight sm:text-[34px]">
            {greeting()}, {user.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-sm text-muted">Siap belajar hari ini?</p>
          {((nextExam && nextExam.days <= 30) || duels > 0) && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {nextExam && nextExam.days <= 30 && (
                <Link
                  href={`/mata-kuliah/${nextExam.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sun-soft px-3.5 text-[13px] font-bold text-sun transition hover:brightness-95 pointer-coarse:h-11"
                >
                  <CalendarClock className="size-4" /> {nextExam.label} {nextExam.name} · {countdown(nextExam.days)}
                </Link>
              )}
              {duels > 0 && (
                <Link
                  href="/duel"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 text-[13px] font-bold text-primary transition hover:brightness-95 pointer-coarse:h-11"
                >
                  <Swords className="size-4" /> {duels} tantangan duel menunggumu
                </Link>
              )}
            </div>
          )}
        </div>
        <NewMaterialButton
          className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6"
        >
          <Plus className="size-5" /> Materi Baru
        </NewMaterialButton>
      </div>

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            className="lift-quiet group flex flex-col gap-3 rounded-3xl border-2 border-line bg-card p-4 sm:flex-row sm:items-center sm:gap-3.5 sm:p-5"
          >
            <IconChip tone={s.tone}>
              <s.icon className={s.flicker ? "flicker size-5" : "size-5"} />
            </IconChip>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{s.label}</p>
              <p className="truncate text-2xl font-bold">
                {s.prefix}
                <CountUp value={s.value} delay={i * 40 + 60} />
                {s.unit && <span className="ml-1.5 text-sm font-normal text-muted">{s.unit}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>

      <TodayPlan tasks={plan.tasks} />

      {/* Level */}
      <Link href="/streak" className="lift-quiet fade-up group mt-6 block rounded-3xl border-2 border-line bg-card p-5 sm:p-6" style={{ animationDelay: "150ms" }}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <IconChip tone="sun">
              <Trophy className="size-5" />
            </IconChip>
            <div>
              <p className="text-lg font-bold">Level {lvl.level}</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{lvl.title}</p>
            </div>
          </div>
          <p className="text-[13px] font-semibold text-muted">
            <span className="text-ink">
              <CountUp value={lvl.current} delay={180} />
            </span>{" "}
            / {lvl.needed} XP
          </p>
        </div>
        <div className="mt-5 h-3 overflow-hidden rounded-full bg-raised">
          <div className="level-progress bar-grow h-full rounded-full" style={{ width: `${Math.max(lvl.progress * 100, 2)}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="flex items-center gap-1.5 text-muted">
            <Flame className="size-4 text-primary" /> <b className="text-ink">{streak}</b> hari
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            <Zap className="size-4 text-sun" /> Hari ini <b className="text-ink">{todayXp}</b> / {goal} XP
          </span>
        </div>
      </Link>

      <h2 className="fade-up mb-4 mt-9 text-xl font-bold" style={{ animationDelay: "180ms" }}>
        Materi Kamu
      </h2>
      <MaterialGrid items={cards} />
    </>
  );
}
