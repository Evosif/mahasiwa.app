import Link from "next/link";
import { BookOpen, Flame, Layers, Plus, Trophy, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, todayWIB } from "@/lib/xp";
import { dailyXpGoal } from "@/lib/onboarding";
import { IconChip } from "@/components/ui";
import { NewMaterialButton } from "@/components/NewMaterial";
import { Material } from "@/models/Material";
import { Flashcard } from "@/models/Flashcard";
import { User } from "@/models/User";
import { MaterialGrid, type MaterialCard } from "./MaterialGrid";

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
  const [materials, dueCards, higher, totalUsers] = await Promise.all([
    Material.find({ userId: user._id }).sort({ createdAt: -1 }).select("title subject status createdAt fileName mimeType summary").lean(),
    Flashcard.countDocuments({ userId: user._id, dueAt: { $lte: new Date() } }),
    User.countDocuments({ xp: { $gt: user.xp } }),
    User.countDocuments(),
  ]);

  const rank = higher + 1;
  const topPct = Math.max(1, Math.round((rank / Math.max(totalUsers, 1)) * 100));
  const streak = liveStreak(user);
  const goal = dailyXpGoal(user.preferences?.dailyMinutes);
  const todayXp = user.lastActiveDate === todayWIB() ? user.dailyXp : 0;
  const lvl = levelFromXp(user.xp);

  const stats = [
    { label: "Total Materi", value: materials.length, unit: "", icon: BookOpen, tone: "primary" as const, href: "/mata-kuliah" },
    { label: "Streak", value: streak, unit: "hari", icon: Flame, tone: "sun" as const, href: "/streak" },
    { label: "Kartu Jatuh Tempo", value: dueCards, unit: "", icon: Layers, tone: "success" as const, href: "/flashcard" },
    { label: "Peringkat", value: `#${rank}`, unit: `top ${topPct}%`, icon: Trophy, tone: "info" as const, href: "/leaderboard" },
  ];

  const cards: MaterialCard[] = materials.map((m) => ({
    id: String(m._id),
    title: m.title,
    subject: m.subject || "",
    type: !m.fileName ? "Teks" : m.mimeType?.startsWith("image/") ? "Foto" : "Dokumen",
    status: m.status,
    snippet: snippet(m.summary ?? ""),
    chapters: (m.summary?.match(/^##\s/gm) ?? []).length,
    createdAt: new Date(m.createdAt).toISOString(),
  }));

  return (
    <>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-tight sm:text-[34px]">
            {greeting()}, {user.name.split(" ")[0]}!
          </h1>
          <p className="mt-1 text-muted">Siap belajar hari ini?</p>
        </div>
        <NewMaterialButton
          className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-[15px] font-semibold text-on-primary transition hover:brightness-105 sm:px-6 sm:py-3.5"
        >
          <Plus className="size-5" /> Materi Baru
        </NewMaterialButton>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            style={{ animationDelay: `${i * 60}ms` }}
            className="lift fade-up flex flex-col gap-3 rounded-3xl border-2 border-line bg-card p-4 sm:flex-row sm:items-center sm:gap-3.5"
          >
            <IconChip tone={s.tone}>
              <s.icon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{s.label}</p>
              <p className="truncate text-xl font-bold">
                {s.value}
                {s.unit && <span className="ml-1.5 text-sm font-normal text-muted">{s.unit}</span>}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Level */}
      <Link href="/streak" className="lift fade-up mt-4 block rounded-3xl border-2 border-line bg-card p-5 sm:p-6" style={{ animationDelay: "240ms" }}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <IconChip tone="sun">
              <Trophy className="size-5" />
            </IconChip>
            <div>
              <p className="text-lg font-bold">Level {lvl.level}</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{lvl.title}</p>
            </div>
          </div>
          <p className="text-sm font-semibold text-muted">
            <span className="text-ink">{lvl.current}</span> / {lvl.needed} XP
          </p>
        </div>
        <div className="mt-5 h-3 overflow-hidden rounded-full bg-raised">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 transition-all duration-700" style={{ width: `${Math.max(lvl.progress * 100, 2)}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-1.5 text-muted">
            <Flame className="size-4 text-danger" /> <b className="text-ink">{streak}</b> hari
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            <Zap className="size-4 text-sun" /> Hari ini <b className="text-ink">{todayXp}</b> / {goal} XP
          </span>
        </div>
      </Link>

      <h2 className="mb-4 mt-9 text-xl font-bold">Materi Kamu</h2>
      <MaterialGrid items={cards} />
    </>
  );
}
