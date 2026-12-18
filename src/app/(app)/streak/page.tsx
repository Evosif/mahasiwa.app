import Link from "next/link";
import { ChevronLeft, ChevronRight, Flame, Shield } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bestStreak, FREEZE_EVERY, liveStreak, MAX_FREEZES } from "@/lib/xp";
import { cn } from "@/lib/utils";
import { addDays, todayWIB } from "@/lib/date";
import { CountUp } from "@/components/ui";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { MahaBandSide } from "@/components/MahaRig";
import { Activity } from "@/models/Activity";
import { dailyXpGoal } from "@/lib/onboarding";
import { WeekXpChart } from "./WeekXpChart";

export const metadata = { title: "Streak" };

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const panel = "rounded-3xl border-2 border-line bg-card";
const sectionLabel = "mb-3 font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted";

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
  const fullShields = freezes >= MAX_FREEZES;

  // Rangkaian streak yang sedang berjalan (berakhir hari ini / kemarin): pita jingga solid; rangkaian lama: jingga muda
  const run = new Set<string>();
  if (streak > 0) for (let d = inChain(today) ? today : addDays(today, -1); inChain(d); d = addDays(d, -1)) run.add(d);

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
  const frozenInMonth = cells.filter((d) => d && isFrozen(d)).length;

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
        className="press grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink pointer-coarse:size-[44px]"
      >
        <Icon className="size-5" strokeWidth={2.2} />
      </Link>
    ) : (
      <span aria-hidden className="grid size-9 place-items-center rounded-full text-muted/40 pointer-coarse:size-[44px]">
        <Icon className="size-5" strokeWidth={2.2} />
      </span>
    );

  /**
   * Pita streak (pola kalender streak ala moodboard): hari berurutan dalam rangkaian disambung jadi satu pil.
   * `inRange` = tetangga masih di baris/bulan yang sama. Mengembalikan sambungan kiri/kanan + warna rangkaian.
   */
  const ribbon = (d: string, col: number, inRange: (x: string) => boolean) => {
    if (!inChain(d)) return null;
    const prev = addDays(d, -1);
    const next = addDays(d, 1);
    return {
      cur: run.has(d),
      left: col > 0 && inRange(prev) && inChain(prev),
      right: col < 6 && inRange(next) && inChain(next),
    };
  };
  const joinTone = (cur: boolean) => (cur ? "bg-primary text-on-primary" : "bg-primary-soft");

  return (
    <div className="mx-auto max-w-[1040px]">
      {/* Pita jingga: angka streak sebagai isi utama (pola layar streak di moodboard) + Maha "menjaga api" */}
      <section className="fade-up relative mb-8 overflow-hidden rounded-[28px] bg-primary text-on-primary sm:min-h-[214px]">
        <div className="relative z-10 px-5 pb-6 pt-6 pr-[8.5rem] sm:px-8 sm:pb-8 sm:pt-7 sm:pr-[13.5rem] lg:pr-[16rem]">
          <h1 className="font-sans text-[12px] font-bold uppercase tracking-[0.08em] text-white/90">Streak</h1>
          <p className="mt-1 flex items-baseline gap-2 text-white">
            <span className="tabular font-display text-[56px] font-bold leading-[0.95] sm:text-[72px]">
              <CountUp value={streak} delay={100} />
            </span>
            <span className="font-display text-[20px] font-bold sm:text-[24px]">hari</span>
          </p>
          <p className="mt-2 max-w-md text-[15px] text-white">{message}</p>
          {!doneToday && (
            <Link href="/dashboard" className="hero-cta mt-5 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-primary-ink">
              <Flame className="size-5" strokeWidth={2.4} /> Mulai belajar
            </Link>
          )}
        </div>
        <MahaBandSide pose="flame" />
      </section>

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2">
        <div className="space-y-8">
          {/* Minggu ini: 7 hari dalam satu pita + pelindung streak */}
          <section className="fade-up" style={{ animationDelay: "80ms" }} aria-labelledby="minggu-ini">
            <h2 id="minggu-ini" className={sectionLabel}>
              Minggu ini
            </h2>
            <div className="divide-y-2 divide-line rounded-3xl border-2 border-line bg-card">
              <ol className="grid grid-cols-7 px-3 pb-4 pt-5 sm:px-5">
                {week.map((d, i) => {
                  const on = isActive(d);
                  const ice = isFrozen(d);
                  const now = d === today;
                  const r = ribbon(d, i, () => true);
                  const label = on ? "aktif" : ice ? "dijaga pelindung streak" : now ? "belum aktif" : d > today ? "belum tiba" : "tidak aktif";
                  return (
                    <li key={d} className="flex flex-col items-center gap-2">
                      <span className="relative flex h-10 w-full items-center justify-center" title={ice ? "Dijaga pelindung streak" : undefined}>
                        {r?.left && <span className={cn("absolute inset-y-0 left-0 w-1/2", joinTone(r.cur))} />}
                        {r?.right && <span className={cn("absolute inset-y-0 right-0 w-1/2", joinTone(r.cur))} />}
                        <span
                          className={cn(
                            "relative grid size-10 place-items-center rounded-full",
                            ice
                              ? "bg-info-soft text-info"
                              : on
                                ? r?.cur
                                  ? "bg-primary text-on-primary"
                                  : "bg-primary-soft text-primary"
                                : now
                                  ? "border-2 border-dashed border-primary/60"
                                  : "bg-raised",
                            d > today && "opacity-50",
                          )}
                        >
                          {on && <Flame className={cn("size-[18px]", now && "flicker")} fill="currentColor" strokeWidth={1.5} />}
                          {ice && <Shield className="size-[18px]" fill="currentColor" strokeWidth={1.5} />}
                          <span className="sr-only">
                            {WEEKDAYS[i]}: {label}
                          </span>
                        </span>
                      </span>
                      <span aria-hidden className={cn("text-xs", now ? "font-bold text-ink" : "text-muted")}>
                        {now ? "Hari ini" : WEEKDAYS[i]}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {/* Pelindung streak: didapat tiap kelipatan 7 hari, dipakai otomatis bila absen */}
              <ShieldMeter
                freezes={freezes}
                pct={fullShields ? 100 : Math.round(((streak % FREEZE_EVERY) / FREEZE_EVERY) * 100)}
                hint={
                  fullShields
                    ? "Penuh. Dipakai otomatis bila kamu absen sehari."
                    : `Dapat 1 lagi saat streak ${nextFreezeAt} hari. Dipakai otomatis bila kamu absen sehari.`
                }
                full={fullShields}
              />
            </div>
          </section>

          <section className="fade-up" style={{ animationDelay: "120ms" }} aria-labelledby="ringkasan">
            <h2 id="ringkasan" className={sectionLabel}>
              Ringkasan
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <Stat icon="trophy" value={best} label="Rekor terpanjang" delay={140} />
              <Stat icon="calendar" value={active.size} label="Total hari aktif" delay={180} />
            </div>
          </section>
        </div>

        {/* Kalender bulanan: rangkaian hari aktif tersambung jadi pita (yang sedang berjalan jingga solid) */}
        <section className="fade-up" style={{ animationDelay: "100ms" }} aria-labelledby="kalender">
          <h2 id="kalender" className={sectionLabel}>
            Kalender
          </h2>
          <div className={cn(panel, "p-4 sm:p-6")}>
            <div className="mb-4 flex items-center justify-between gap-2">
              {nav(shiftMonth(month, -1), month > firstMonth, "Bulan sebelumnya", ChevronLeft)}
              <div className="text-center">
                <p className="font-display text-lg font-bold capitalize leading-tight">{monthLabel(month)}</p>
                <p className="tabular text-sm text-muted">
                  {activeInMonth} hari aktif{frozenInMonth > 0 && ` · ${frozenInMonth} dijaga pelindung`}
                </p>
              </div>
              {nav(shiftMonth(month, 1), month < thisMonth, "Bulan berikutnya", ChevronRight)}
            </div>

            <div className="grid grid-cols-7 gap-y-2 text-center">
              {WEEKDAYS.map((w) => (
                <span key={w} className="pb-1 text-xs font-medium text-muted">
                  {w}
                </span>
              ))}
              {cells.map((d, i) => {
                if (!d) return <span key={`x${i}`} />;
                const on = isActive(d);
                const ice = isFrozen(d);
                const r = ribbon(d, i % 7, (x) => x.slice(0, 7) === month);
                return (
                  <span key={d} className="relative flex h-9 items-center justify-center" title={on ? "Aktif" : ice ? "Dijaga pelindung streak" : undefined}>
                    {r?.left && <span className={cn("absolute inset-y-0 left-0 w-1/2", joinTone(r.cur))} />}
                    {r?.right && <span className={cn("absolute inset-y-0 right-0 w-1/2", joinTone(r.cur))} />}
                    <span
                      className={cn(
                        "tabular relative grid size-9 place-items-center rounded-full text-sm",
                        ice
                          ? "bg-info-soft font-bold text-info"
                          : on
                            ? r?.cur
                              ? "bg-primary font-bold text-on-primary"
                              : "bg-primary-soft font-semibold text-primary"
                            : d === today
                              ? "border-2 border-dashed border-primary/60 font-semibold"
                              : d > today
                                ? "text-muted/50"
                                : "text-muted",
                      )}
                    >
                      {Number(d.slice(8))}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      <section className="fade-up mt-8" style={{ animationDelay: "160ms" }} aria-labelledby="xp-minggu">
        <h2 id="xp-minggu" className={sectionLabel}>
          XP 7 hari terakhir
        </h2>
        <WeekXpChart days={lastWeek} goal={dailyXpGoal(user.preferences?.dailyMinutes)} today={today} />
      </section>
    </div>
  );
}

const BAR = { amber: "var(--flat-amber)", green: "var(--flat-green)" } as const;

/** Baris pelindung streak (pola Meter Dashboard): ikon flat, jumlah pelindung, bar tebal menuju pelindung berikutnya. */
function ShieldMeter({ freezes, pct, hint, full }: { freezes: number; pct: number; hint: string; full: boolean }) {
  return (
    <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
      <FlatIcon name="shield" className="size-10" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-bold">Pelindung streak</p>
          <p className="tabular shrink-0 text-[13px] font-semibold text-muted">
            {freezes} / {MAX_FREEZES}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Menuju pelindung streak berikutnya"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="mt-2 h-4 overflow-hidden rounded-full bg-raised"
        >
          {pct > 0 && <div className="meter-fill bar-grow relative h-full rounded-full" style={{ width: `${Math.max(pct, 6)}%`, background: BAR[full ? "green" : "amber"] }} />}
        </div>
        <p className="mt-1.5 text-[12.5px] leading-snug text-muted">{hint}</p>
      </div>
    </div>
  );
}

/** Angka ringkasan tanpa kotak (pola "Overview" di moodboard): ikon flat + angka besar + label kecil. */
function Stat({ icon, value, label, delay }: { icon: FlatIconName; value: number; label: string; delay: number }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl p-3 sm:p-4">
      <FlatIcon name={icon} className="size-10 sm:size-11" />
      <div className="min-w-0">
        <p className="tabular truncate text-[22px] font-bold leading-tight sm:text-2xl">
          <CountUp value={value} delay={delay} />
          <span className="ml-1 text-[15px] font-semibold">hari</span>
        </p>
        <p className="truncate text-[13px] text-muted">{label}</p>
      </div>
    </div>
  );
}
