import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Flame, Shield } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bestStreak, FREEZE_EVERY, liveStreak, MAX_FREEZES } from "@/lib/xp";
import { cn } from "@/lib/utils";
import { addDays, todayWIB } from "@/lib/date";
import { CountUp } from "@/components/ui";
import { Activity } from "@/models/Activity";
import { dailyXpGoal } from "@/lib/onboarding";
import { WeekXpChart } from "./WeekXpChart";

export const metadata = { title: "Streak" };

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const panel = "rounded-3xl border-2 border-line bg-card";

const dayOfWeek = (d: string) => (new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = Senin
const monthLabel = (ym: string) => new Date(ym + "-01T00:00:00Z").toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const shiftMonth = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

export default async function StreakPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const user = await requireUser();
  const { bulan } = await searchParams;
  const today = todayWIB();

  const acts = await Activity.find({ userId: user._id, xp: { $gt: 0 } }).select("date xp").lean();
  const active = new Set(acts.map((a) => a.date));
  if (user.lastActiveDate === today && user.dailyXp > 0) active.add(today);

  // XP 7 hari terakhir untuk grafik mingguan (hari ini diambil dari User.dailyXp, sama dengan Dashboard)
  const xpByDay = new Map(acts.map((a) => [a.date, a.xp ?? 0]));
  if (user.lastActiveDate === today) xpByDay.set(today, Math.max(xpByDay.get(today) ?? 0, user.dailyXp ?? 0));
  const lastWeek = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((date) => ({ date, xp: xpByDay.get(date) ?? 0 }));
  const isActive = (d: string) => active.has(d);
  // Hari yang dijaga pelindung streak: tidak aktif, tapi tidak memutus streak
  const frozen = new Set((user.frozenDays ?? []).filter((d) => !active.has(d)));
  const isFrozen = (d: string) => frozen.has(d);
  const inChain = (d: string) => isActive(d) || isFrozen(d);

  const streak = liveStreak(user);
  const best = Math.max(bestStreak([...active, ...frozen]), streak);
  const doneToday = isActive(today);
  const freezes = Math.min(user.streakFreezes ?? 0, MAX_FREEZES);
  const nextFreezeAt = (Math.floor(streak / FREEZE_EVERY) + 1) * FREEZE_EVERY;

  // Minggu ini (Senin–Minggu)
  const monday = addDays(today, -dayOfWeek(today));
  const week = WEEKDAYS.map((_, i) => addDays(monday, i));

  // Kalender bulanan, bisa digeser dari bulan pertama akun sampai bulan ini
  const thisMonth = today.slice(0, 7);
  const firstMonth = [...active].sort()[0]?.slice(0, 7) ?? thisMonth;
  const month = bulan && /^\d{4}-\d{2}$/.test(bulan) && bulan >= firstMonth && bulan <= thisMonth ? bulan : thisMonth;
  const first = `${month}-01`;
  const daysInMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const cells = [
    ...Array<string>(dayOfWeek(first)).fill(""),
    ...Array.from({ length: daysInMonth }, (_, i) => addDays(first, i)),
  ];
  const activeInMonth = cells.filter((d) => d && isActive(d)).length;

  const message = doneToday
    ? "Streak hari ini aman. Sampai jumpa besok!"
    : streak > 0 && isFrozen(addDays(today, -1))
      ? `Pelindung menjaga streakmu kemarin. Belajar hari ini supaya ${streak} hari terus menyala.`
      : streak > 0
      ? `Belajar sedikit hari ini supaya streak ${streak} hari tidak putus.`
      : "Mulai streak baru hari ini. Cukup satu aktivitas kecil.";

  const nav = (target: string, enabled: boolean, label: string, Icon: typeof ChevronLeft) =>
    enabled ? (
      <Link
        href={target === thisMonth ? "/streak" : `/streak?bulan=${target}`}
        scroll={false}
        aria-label={label}
        className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:size-[44px]"
      >
        <Icon className="size-5" />
      </Link>
    ) : (
      <span aria-hidden className="grid size-9 place-items-center rounded-full text-muted/40 pointer-coarse:size-[44px]">
        <Icon className="size-5" />
      </span>
    );

  return (
    <div className="mx-auto max-w-[1040px]">
      <div className="fade-up mb-7">
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">Streak</h1>
        <p className="mt-1.5 text-muted">Belajar sedikit setiap hari lebih ampuh daripada banyak sekaligus.</p>
      </div>

      <div className="stagger grid gap-4 lg:grid-cols-2">
        {/* Streak sekarang */}
        <section className={cn(panel, "flex flex-col items-center p-6 text-center sm:p-8")}>
          <span
            className={cn("pop-in grid size-20 place-items-center rounded-full", doneToday ? "bg-primary-soft text-primary" : "bg-raised text-muted")}
            style={{ animationDelay: "80ms" }}
          >
            <Flame className={cn("size-10", doneToday && "flicker")} fill="currentColor" strokeWidth={1.5} />
          </span>
          <p className="mt-4 font-display text-6xl font-bold leading-none">
            <CountUp value={streak} delay={100} />
          </p>
          <p className="mt-1.5 font-semibold">{streak ? "hari berturut-turut" : "Belum ada streak"}</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            {doneToday && <Check className="size-4 shrink-0 text-success" strokeWidth={3} />}
            {message}
          </p>

          <ol className="mt-6 grid w-full max-w-sm grid-cols-7 gap-1.5">
            {week.map((d, i) => {
              const on = isActive(d);
              const ice = isFrozen(d);
              const now = d === today;
              return (
                <li key={d} className="flex flex-col items-center gap-1.5">
                  <span
                    title={ice ? "Dijaga pelindung streak" : undefined}
                    className={cn(
                      "grid size-9 place-items-center rounded-full",
                      on ? "pop-in bg-primary text-on-primary" : ice ? "bg-info-soft text-info" : now ? "border-2 border-dashed border-primary/60" : "bg-raised",
                      d > today && "opacity-50",
                    )}
                    style={on ? { animationDelay: `${180 + i * 40}ms` } : undefined}
                  >
                    {on && <Flame className="size-4" fill="currentColor" strokeWidth={1.5} />}
                    {ice && <Shield className="size-4" fill="currentColor" strokeWidth={1.5} />}
                  </span>
                  <span className={cn("text-xs", now ? "font-bold text-ink" : "text-muted")}>{WEEKDAYS[i]}</span>
                </li>
              );
            })}
          </ol>

          {!doneToday && (
            <Link
              href="/dashboard"
              className="btn-3d mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-6 text-sm font-semibold text-on-primary pointer-coarse:h-[44px]"
            >
              Mulai belajar
            </Link>
          )}

          {/* Pelindung streak: didapat tiap kelipatan 7 hari, dipakai otomatis bila absen */}
          <div className="mt-6 flex w-full max-w-sm items-center gap-3 rounded-2xl bg-paper p-3.5 text-left">
            <div className="flex shrink-0 gap-1" aria-hidden>
              {Array.from({ length: MAX_FREEZES }, (_, i) => (
                <span key={i} className={cn("grid size-9 place-items-center rounded-full", i < freezes ? "bg-info-soft text-info" : "bg-raised text-muted/50")}>
                  <Shield className="size-5" fill={i < freezes ? "currentColor" : "none"} strokeWidth={1.6} />
                </span>
              ))}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">
                {freezes} / {MAX_FREEZES} pelindung streak
              </p>
              <p className="text-[12.5px] leading-snug text-muted">
                {freezes >= MAX_FREEZES
                  ? "Penuh. Kalau absen sehari, pelindung dipakai otomatis supaya streak tidak putus."
                  : `Dapat 1 lagi saat streak ${nextFreezeAt} hari. Dipakai otomatis bila kamu absen sehari.`}
              </p>
            </div>
          </div>

          <div className="mt-auto w-full pt-6">
            <div className="grid grid-cols-2 divide-x-2 divide-line border-t-2 border-line pt-5">
              <div>
                <p className="text-xl font-bold"><CountUp value={best} delay={150} /> <span className="text-sm font-medium text-muted">hari</span></p>
                <p className="text-[13px] text-muted">Rekor terpanjang</p>
              </div>
              <div>
                <p className="text-xl font-bold"><CountUp value={active.size} delay={150} /> <span className="text-sm font-medium text-muted">hari</span></p>
                <p className="text-[13px] text-muted">Total hari aktif</p>
              </div>
            </div>
          </div>
        </section>

        {/* Kalender bulanan */}
        <section className={cn(panel, "p-5 sm:p-7")}>
          <div className="mb-4 flex items-center justify-between gap-2">
            {nav(shiftMonth(month, -1), month > firstMonth, "Bulan sebelumnya", ChevronLeft)}
            <div className="text-center">
              <h2 className="text-lg font-bold capitalize leading-tight">{monthLabel(month)}</h2>
              <p className="text-sm text-muted">{activeInMonth} hari aktif</p>
            </div>
            {nav(shiftMonth(month, 1), month < thisMonth, "Bulan berikutnya", ChevronRight)}
          </div>

          <div className="grid grid-cols-7 gap-y-1.5 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="pb-1 text-xs font-medium text-muted">{w}</span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={`x${i}`} />;
              const on = isActive(d);
              const ice = isFrozen(d);
              const col = i % 7;
              // Hari aktif berurutan (termasuk hari yang dijaga pelindung) disambung pita tipis, seperti kalender streak.
              const joinLeft = (on || ice) && col > 0 && inChain(addDays(d, -1)) && d.slice(8) !== "01";
              const joinRight = (on || ice) && col < 6 && inChain(addDays(d, 1)) && addDays(d, 1).slice(0, 7) === month;
              return (
                <span key={d} className="relative grid h-10 place-items-center" title={on ? "Aktif" : ice ? "Dijaga pelindung streak" : undefined}>
                  {joinLeft && <span className="absolute inset-y-1 left-0 w-1/2 bg-primary-soft" />}
                  {joinRight && <span className="absolute inset-y-1 right-0 w-1/2 bg-primary-soft" />}
                  <span
                    style={on ? { animationDelay: `${120 + i * 8}ms` } : undefined}
                    className={cn(
                      "relative grid size-8 place-items-center rounded-full text-sm",
                      on ? "pop-in bg-primary font-semibold text-on-primary" : ice ? "bg-info-soft font-semibold text-info" : d === today ? "border-2 border-dashed border-primary/60 font-semibold" : d > today ? "text-muted/50" : "text-muted",
                    )}
                  >
                    {Number(d.slice(8))}
                  </span>
                </span>
              );
            })}
          </div>
        </section>
      </div>

      <div className="fade-up mt-4" style={{ animationDelay: "160ms" }}>
        <WeekXpChart days={lastWeek} goal={dailyXpGoal(user.preferences?.dailyMinutes)} today={today} />
      </div>
    </div>
  );
}
