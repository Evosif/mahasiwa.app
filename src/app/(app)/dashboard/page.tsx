import Link from "next/link";
import { BookOpen, CalendarClock, Flame, Layers, Plus, Trophy, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, xpRank } from "@/lib/xp";
import { dailyXpGoal } from "@/lib/onboarding";
import { CountUp, IconChip } from "@/components/ui";
import { NewMaterialButton } from "@/components/NewMaterial";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { MaterialGrid } from "./MaterialGrid";
import { countdown, upcomingExams } from "@/lib/courses";
import { todayWIB } from "@/lib/date";
import { STUDY_CARDS } from "@/lib/flashcards";
import { MATERIAL_CARD_FIELDS, toMaterialCard } from "@/lib/cards";

export const metadata = { title: "Dashboard" };

function greeting() {
  const h = (new Date().getUTCHours() + 7) % 24;
  return h < 11 ? "Selamat Pagi" : h < 15 ? "Selamat Siang" : h < 18 ? "Selamat Sore" : "Selamat Malam";
}

export default async function Dashboard() {
  const user = await requireUser();
  const [exams, materials, dueCards, board] = await Promise.all([
    upcomingExams(user._id),
    Material.find({ userId: user._id }).sort({ createdAt: -1 }).select(MATERIAL_CARD_FIELDS).lean(),
    Flashcard.countDocuments({ userId: user._id, ...STUDY_CARDS, dueAt: { $lte: new Date() } }),
    xpRank(user.xp),
  ]);
  const nextExam = exams[0] ?? null;

  // Peringkat sama dengan Leaderboard (tab Total); belum punya XP = belum masuk peringkat
  const rank = board.rank;
  const topPct = rank ? Math.min(100, Math.max(1, Math.round((rank / Math.max(board.total, 1)) * 100))) : 0;
  const streak = liveStreak(user);
  const goal = dailyXpGoal(user.preferences?.dailyMinutes);
  const activeToday = user.lastActiveDate === todayWIB();
  const todayXp = activeToday ? user.dailyXp : 0;
  const lvl = levelFromXp(user.xp);
  const TierIcon = lvl.tier.icon;

  const stats = [
    { label: "Total Materi", value: materials.length, unit: "", icon: BookOpen, tone: "primary" as const, href: "/mata-kuliah" },
    { label: "Streak", value: streak, unit: "hari", icon: Flame, tone: "sun" as const, href: "/streak", flicker: streak > 0 && activeToday },
    { label: "Kartu Jatuh Tempo", value: dueCards, unit: "", icon: Layers, tone: "success" as const, href: "/flashcard" },
    { label: "Peringkat", value: rank ?? null, prefix: "#", unit: rank ? `top ${topPct}%` : "", icon: Trophy, tone: "info" as const, href: "/leaderboard?p=semua" },
  ];

  const cards = materials.map(toMaterialCard);

  return (
    <>
      <div className="fade-up mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight sm:text-[34px]">
            {greeting()}, {user.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-sm text-muted">Siap belajar hari ini?</p>
          {nextExam && nextExam.days <= 30 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Link
                href={`/mata-kuliah/${nextExam.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sun-soft px-3.5 text-[13px] font-bold text-sun transition hover:brightness-95 pointer-coarse:h-11"
              >
                <CalendarClock className="size-4" /> {nextExam.label} {nextExam.name} · {countdown(nextExam.days)}
              </Link>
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
                {s.value === null ? (
                  "—"
                ) : (
                  <>
                    {s.prefix}
                    <CountUp value={s.value} delay={i * 40 + 60} />
                  </>
                )}
                {s.unit && <span className="ml-1.5 text-sm font-normal text-muted">{s.unit}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Level */}
      <Link href="/level" className="lift-quiet fade-up group mt-6 block rounded-3xl border-2 border-line bg-card p-5 sm:p-6" style={{ animationDelay: "150ms" }}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <IconChip tone={lvl.tier.tone}>
              <TierIcon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="text-lg font-bold">Level {lvl.level}</p>
              <p className="truncate text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{lvl.title}</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[13px] font-semibold text-muted">
              <span className="text-ink">
                <CountUp value={lvl.current} delay={180} />
              </span>{" "}
              / {lvl.needed} XP
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              Berikutnya: <span className="font-semibold text-ink">{lvl.nextTitle}</span>
            </p>
          </div>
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
