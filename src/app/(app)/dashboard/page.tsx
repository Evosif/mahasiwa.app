import Link from "next/link";
import { CalendarClock, Flame, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, MAX_FREEZES, xpRank } from "@/lib/xp";
import { dailyXpGoal } from "@/lib/onboarding";
import { CountUp } from "@/components/ui";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { MahaFlat } from "@/components/MahaFlat";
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
  const goalPct = Math.min(100, Math.round((todayXp / Math.max(1, goal)) * 100));
  const reached = todayXp >= goal;
  const freezes = user.streakFreezes ?? 0;
  const streakAtRisk = streak > 0 && !activeToday;
  const lvl = levelFromXp(user.xp);

  const today = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
  const firstName = user.name.split(" ")[0];

  // Ringkasan ala "Overview": ikon flat + angka besar + label, tanpa kotak (moodboard redesign 2026-12-18)
  const stats = [
    { label: "Streak", value: streak, unit: "hari", icon: "flame" as const, href: "/streak" },
    { label: "Materi", value: materials.length, unit: "", icon: "book" as const, href: "/mata-kuliah" },
    { label: "Kartu jatuh tempo", value: dueCards, unit: "", icon: "cards" as const, href: "/flashcard" },
    { label: rank ? `Peringkat · top ${topPct}%` : "Peringkat", value: rank ?? null, prefix: "#", unit: "", icon: "trophy" as const, href: "/leaderboard?p=semua" },
  ];

  const cards = materials.map(toMaterialCard);

  return (
    <>
      {/* Pita sambutan: jingga solid + Maha v7 muncul dari tepi bawah (seperti header berwarna di moodboard) */}
      <section className="fade-up relative mb-8 overflow-hidden rounded-[28px] bg-primary text-on-primary sm:min-h-[250px]">
        <div className="relative z-10 max-w-[34rem] px-5 pb-6 pt-6 pr-[8.5rem] sm:px-8 sm:pb-8 sm:pt-8 sm:pr-8">
          <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-white/90">{today}</p>
          <h1 className="mt-1.5 text-[26px] font-bold leading-tight text-white sm:text-[34px]">
            {greeting()}, {firstName}!
          </h1>
          <p className="mt-1 text-[15px] text-white">Siap belajar hari ini?</p>
          {((nextExam && nextExam.days <= 30) || streakAtRisk) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {/* Streak belum aman hari ini: arahkan ke cara tercepat menjaganya (kartu jatuh tempo) */}
              {streakAtRisk && (
                <Link
                  href={dueCards > 0 ? "/flashcard" : "/streak"}
                  className="press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-bold text-white hover:bg-white/25 pointer-coarse:min-h-11"
                >
                  <Flame className="size-4 shrink-0" /> Jaga streak {streak} hari{dueCards > 0 ? ` · ulas ${dueCards} kartu` : " · belajar sebentar"}
                </Link>
              )}
              {nextExam && nextExam.days <= 30 && (
                <Link
                  href={`/mata-kuliah/${nextExam.id}`}
                  className="press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-bold text-white hover:bg-white/25 pointer-coarse:min-h-11"
                >
                  <CalendarClock className="size-4 shrink-0" /> {nextExam.label} {nextExam.name} · {countdown(nextExam.days)}
                </Link>
              )}
            </div>
          )}
          <NewMaterialButton className="hero-cta mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-primary-ink">
            <Plus className="size-5" strokeWidth={2.5} /> Materi Baru
          </NewMaterialButton>
        </div>
        {/* lingkaran lembut di belakang Maha supaya badan oranyenya terbaca di atas pita oranye */}
        {/* Maha miring mengintip dari sisi kanan pita sambil bilang "Haloo!" */}
        <div aria-hidden className="pointer-events-none absolute -bottom-5 -right-9 w-[175px] sm:-bottom-7 sm:-right-10 sm:w-[270px]">
          <span className="maha-hello absolute -left-2 top-[18%] -translate-x-full rounded-2xl bg-white px-3 py-1.5 text-[13px] font-bold text-primary-ink sm:-left-4 sm:top-[6%] sm:px-4 sm:py-2 sm:text-base">
            Haloo!
            <span className="absolute -bottom-1.5 right-4 size-3 rotate-45 rounded-[2px] bg-white" />
          </span>
          <div className="maha-peek origin-bottom-right -rotate-[14deg]">
            <MahaFlat className="w-full" />
          </div>
        </div>
      </section>

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Hari ini: target harian, level, pelindung streak (meteran progres, bukan daftar tugas) */}
        <section className="fade-up" style={{ animationDelay: "80ms" }} aria-labelledby="hari-ini">
          <h2 id="hari-ini" className="mb-3 font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted">
            Hari ini
          </h2>
          <div className="divide-y-2 divide-line rounded-3xl border-2 border-line bg-card">
            <Meter
              icon="target"
              title="Target harian"
              value={`${todayXp} / ${goal} XP`}
              hint={reached ? "Tercapai, mantap!" : todayXp > 0 ? `${goal - todayXp} XP lagi` : "Belum mulai hari ini"}
              pct={goalPct}
              tone={reached ? "green" : "amber"}
              action={<Link href="/onboarding?edit=1" className="text-[12.5px] font-bold text-primary hover:underline">Ubah</Link>}
            />
            <Meter
              icon="bolt"
              title={`Level ${lvl.level}`}
              value={`${lvl.current} / ${lvl.needed} XP`}
              hint={`${lvl.needed - lvl.current} XP lagi ke Level ${lvl.level + 1}`}
              pct={Math.round(lvl.progress * 100)}
              tone="orange"
            />
            <Link href="/streak" className="group flex items-center gap-4 rounded-b-[22px] px-4 py-4 transition-colors hover:bg-raised/60 active:bg-raised sm:px-5">
              <FlatIcon name="shield" className="size-10" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">Pelindung streak</p>
                <p className="text-[13px] text-muted">Menjaga streak saat kamu absen sehari</p>
              </div>
              <span className="flex gap-1" aria-label={`${freezes} dari ${MAX_FREEZES} pelindung`}>
                {Array.from({ length: MAX_FREEZES }, (_, i) => (
                  <FlatIcon key={i} name={i < freezes ? "shield" : "shield-empty"} className="size-7" />
                ))}
              </span>
            </Link>
          </div>
        </section>

        <section className="fade-up" style={{ animationDelay: "120ms" }} aria-labelledby="ringkasan">
          <h2 id="ringkasan" className="mb-3 font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted">
            Ringkasan
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {stats.map((s, i) => (
              <Link key={s.href} href={s.href} className="press flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-raised/70 sm:p-4">
                <FlatIcon name={s.icon} className="size-10 sm:size-11" />
                <div className="min-w-0">
                  <p className="tabular truncate text-[22px] font-bold leading-tight sm:text-2xl">
                    {s.value === null ? (
                      "—"
                    ) : (
                      <>
                        {s.prefix}
                        <CountUp value={s.value} delay={i * 40 + 60} />
                      </>
                    )}
                    {s.unit && <span className="ml-1 text-[15px] font-semibold">{s.unit}</span>}
                  </p>
                  <p className="truncate text-[13px] text-muted">{s.label}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <h2 className="fade-up mb-4 mt-10 text-xl font-bold" style={{ animationDelay: "160ms" }}>
        Materi Kamu
      </h2>
      <MaterialGrid items={cards} />
    </>
  );
}

const BAR = { amber: "var(--flat-amber)", green: "var(--flat-green)", orange: "var(--flat-orange)" } as const;

/** Satu baris meteran: ikon flat, judul + angka, bilah progres tebal ala "quest" (moodboard). */
function Meter({ icon, title, value, hint, pct, tone, action }: { icon: FlatIconName; title: string; value: string; hint: string; pct: number; tone: keyof typeof BAR; action?: React.ReactNode }) {
  const width = Math.min(100, Math.max(0, pct));
  return (
    <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
      <FlatIcon name={icon} className="size-10" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-bold">{title}</p>
          <p className="tabular shrink-0 text-[13px] font-semibold text-muted">{value}</p>
        </div>
        <div
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={width}
          className="mt-2 h-4 overflow-hidden rounded-full bg-raised"
        >
          {width > 0 && (
            <div className="meter-fill bar-grow relative h-full rounded-full" style={{ width: `${Math.max(width, 6)}%`, background: BAR[tone] }} />
          )}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-3">
          <p className="truncate text-[12.5px] text-muted">{hint}</p>
          {action}
        </div>
      </div>
    </div>
  );
}
