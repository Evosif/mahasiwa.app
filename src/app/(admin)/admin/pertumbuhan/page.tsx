import { internalIds, requireAdmin } from "@/lib/admin";
import { activeDays, change, countByDay, diffDays, lastDays, parseRange, pct, series, shortDate, uniqueActive, weekOf } from "@/lib/admin-stats";
import { cn, formatNumber } from "@/lib/utils";
import { addDays, dayWIB, startOfDayWIB, todayWIB } from "@/lib/date";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { TrendChart } from "../charts";
import { AdminHeader, HBars, Kpi, KpiRow, RangePicker, Section, withRange } from "../ui";

export const metadata = { title: "Admin · Pertumbuhan" };
export const dynamic = "force-dynamic";

/** 12 mnt / 3 jam / 2 hari */
const minutesLabel = (m: number) => (m < 60 ? `${Math.max(1, Math.round(m))} mnt` : m < 48 * 60 ? `${Math.round(m / 60)} jam` : `${Math.round(m / 1440)} hari`);

/** Pertumbuhan: tren harian (vs periode sebelumnya), corong aktivasi pendaftar baru, retensi & kohort mingguan. */
export default async function GrowthPage({ searchParams }: { searchParams: Promise<{ rentang?: string }> }) {
  await requireAdmin();
  const range = parseRange((await searchParams).rentang);
  const today = todayWIB();
  const days = lastDays(range);
  const prevDays = lastDays(range * 2).slice(0, range);
  const start = days[0];
  const prevStart = prevDays[0];
  const startDate = startOfDayWIB(start);
  const prevDate = startOfDayWIB(prevStart);
  // Data bersih: akun admin & uji tidak dihitung
  const exclude = await internalIds();
  const real = { _id: { $nin: exclude } };
  const byReal = { userId: { $nin: exclude } };

  const [recent, active, xpAgg, materialAgg, quizAgg, cohortUsers] = await Promise.all([
    User.find({ ...real, createdAt: { $gte: prevDate } }).select("createdAt onboarded").lean(),
    activeDays({ since: [prevStart, todayWIB(29)].sort()[0], exclude }),
    Activity.aggregate<{ _id: string; xp: number }>([{ $match: { ...byReal, date: { $gte: prevStart } } }, { $group: { _id: "$date", xp: { $sum: "$xp" } } }]),
    Material.aggregate<{ _id: string; n: number }>([
      { $match: { ...byReal, createdAt: { $gte: prevDate } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Jakarta" } }, n: { $sum: 1 } } },
    ]),
    QuizAttempt.aggregate<{ _id: string; n: number }>([
      { $match: { ...byReal, createdAt: { $gte: prevDate } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Jakarta" } }, n: { $sum: 1 } } },
    ]),
    User.find({ ...real, createdAt: { $gte: startOfDayWIB(todayWIB(120)) } }).select("createdAt").lean(),
  ]);

  const signupDays = countByDay(recent.map((u) => dayWIB(u.createdAt)));
  const xpDays = new Map(xpAgg.map((x) => [x._id, x.xp]));
  const materialDays = new Map(materialAgg.map((m) => [m._id, m.n]));
  const quizDays = new Map(quizAgg.map((m) => [m._id, m.n]));
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const signupsNow = sum(series(days, signupDays));
  const signupsPrev = sum(series(prevDays, signupDays));
  const activeNow = uniqueActive(active.byDay, start);
  const activePrev = uniqueActive(active.byDay, prevStart, addDays(start, -1));
  const mau = uniqueActive(active.byDay, todayWIB(29));
  const dauAvg = lastDays(30).reduce((s, d) => s + (active.byDay.get(d)?.size ?? 0), 0) / 30;
  const trend = (map: Map<string, number>) => ({ data: days.map((d) => ({ label: shortDate(d), value: map.get(d) ?? 0 })), compare: series(prevDays, map) });

  // --- Corong aktivasi: pendaftar dalam rentang ini
  const cohort = recent.filter((u) => u.createdAt >= startDate);
  const ids = cohort.map((u) => u._id);
  const [uploaders, readers, quizzers, cohortDays, firstMaterial, firstQuiz] = await Promise.all([
    Material.distinct("userId", { userId: { $in: ids } }),
    Material.distinct("userId", { userId: { $in: ids }, "readChapters.0": { $exists: true } }),
    QuizAttempt.distinct("userId", { userId: { $in: ids } }),
    activeDays({ userIds: ids }),
    Material.aggregate<{ _id: unknown; at: Date }>([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", at: { $min: "$createdAt" } } }]),
    QuizAttempt.aggregate<{ _id: unknown; at: Date }>([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", at: { $min: "$createdAt" } } }]),
  ]);
  // Kecepatan aktivasi: berapa lama dari mendaftar sampai langkah penting pertama (median, menit)
  const joined = new Map(cohort.map((u) => [String(u._id), u.createdAt.getTime()]));
  const speed = (list: { _id: unknown; at: Date }[]) => {
    const mins = list.map((x) => (x.at.getTime() - (joined.get(String(x._id)) ?? x.at.getTime())) / 60_000).sort((a, b) => a - b);
    return { median: mins.length ? mins[Math.floor(mins.length / 2)] : null, sameDay: mins.filter((m) => m <= 24 * 60).length };
  };
  const toMaterial = speed(firstMaterial);
  const toQuiz = speed(firstQuiz);
  const returned = ids.filter((id) => (cohortDays.byUser.get(String(id))?.size ?? 0) >= 2).length;
  const funnel = [
    { label: "Mendaftar", value: cohort.length },
    { label: "Selesai onboarding", value: cohort.filter((u) => u.onboarded).length },
    { label: "Mengunggah materi", value: uploaders.length },
    { label: "Selesai membaca 1 bab", value: readers.length },
    { label: "Mengerjakan kuis", value: quizzers.length },
    { label: "Kembali di hari lain", value: returned },
  ];
  const drops = funnel.slice(1).map((step, i) => ({ from: funnel[i].label, to: step.label, lost: funnel[i].value - step.value }));
  const worst = drops.reduce<(typeof drops)[number] | null>((w, d) => (d.lost > (w?.lost ?? 0) ? d : w), null);

  // --- Retensi: D1 / D7 / D30 + kohort mingguan (8 minggu)
  const retentionDays = await activeDays({ userIds: cohortUsers.map((u) => u._id) });
  const retention = { d1: [0, 0], d7: [0, 0], d30: [0, 0] };
  const WEEKS = 8;
  const thisWeek = weekOf(today);
  const cohorts = Array.from({ length: WEEKS }, (_, i) => ({ week: addDays(thisWeek, -7 * (WEEKS - 1 - i)), size: 0, weeks: Array<number>(WEEKS).fill(0) }));
  for (const u of cohortUsers) {
    const signup = dayWIB(u.createdAt);
    const age = diffDays(signup, today);
    const offsets = [...(retentionDays.byUser.get(String(u._id)) ?? [])].map((d) => diffDays(signup, d));
    const within = (a: number, b: number) => offsets.some((x) => x >= a && x <= b);
    if (age >= 1) {
      retention.d1[1]++;
      if (within(1, 1)) retention.d1[0]++;
    }
    if (age >= 8) {
      retention.d7[1]++;
      if (within(6, 8)) retention.d7[0]++;
    }
    if (age >= 32) {
      retention.d30[1]++;
      if (within(28, 32)) retention.d30[0]++;
    }
    const c = cohorts.find((x) => x.week === weekOf(signup));
    if (!c) continue;
    c.size++;
    const activeWeeks = new Set([...(retentionDays.byUser.get(String(u._id)) ?? [])].map((d) => Math.floor(diffDays(c.week, weekOf(d)) / 7)));
    activeWeeks.add(0); // minggu mendaftar dihitung aktif
    for (const w of activeWeeks) if (w >= 0 && w < WEEKS) c.weeks[w]++;
  }

  const rangeLabel = `${range} hari`;
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Pertumbuhan" desc="Apakah pengguna bertambah, mulai belajar, dan kembali lagi. Garis abu di grafik = periode sebelumnya.">
        <RangePicker range={range} href={withRange("/admin/pertumbuhan")} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Pendaftar baru" value={signupsNow} delta={change(signupsNow, signupsPrev)} sub={rangeLabel} />
        <Kpi label="Pengguna aktif" value={activeNow} delta={change(activeNow, activePrev)} sub={rangeLabel} />
        <Kpi label="Kelekatan (DAU/MAU)" value={`${pct(dauAvg, mau)}%`} sub="rata-rata aktif harian ÷ aktif 30 hari" />
        <Kpi label="Aktivasi" value={`${pct(uploaders.length, cohort.length)}%`} sub="pendaftar baru yang mengunggah materi" />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="daftar" title="Pendaftar baru per hari">
          <TrendChart {...trend(signupDays)} unit="pendaftar" />
        </Section>
        <Section id="xp" title="XP dikumpulkan per hari" desc="Gambaran seberapa banyak belajar yang terjadi.">
          <TrendChart {...trend(xpDays)} unit="XP" />
        </Section>
        <Section id="materi" title="Materi diunggah per hari">
          <TrendChart {...trend(materialDays)} unit="materi" />
        </Section>
        <Section id="kuis" title="Kuis dikerjakan per hari">
          <TrendChart {...trend(quizDays)} unit="kuis" />
        </Section>
      </div>

      <Section id="corong" title="Corong aktivasi" desc={`Pendaftar ${rangeLabel} terakhir: sampai langkah mana mereka sampai.`}>
        <HBars rows={funnel.map((f) => ({ label: f.label, value: f.value, note: cohort.length ? `${pct(f.value, cohort.length)}%` : undefined }))} empty="Belum ada pendaftar pada rentang ini." />
        {worst && worst.lost > 0 && (
          <p className="mt-4 rounded-2xl bg-sun-soft px-3.5 py-2.5 text-sm text-ink">
            Paling banyak berhenti di antara <b>{worst.from}</b> → <b>{worst.to}</b> ({formatNumber(worst.lost)} orang).
          </p>
        )}
        <h3 className="mb-3 mt-6 text-sm font-semibold">Kecepatan aktivasi</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["Daftar → unggah materi pertama", toMaterial, uploaders.length],
              ["Daftar → kuis pertama", toQuiz, quizzers.length],
            ] as const
          ).map(([name, sp, n]) => (
            <div key={name} className="rounded-2xl bg-raised/60 p-3 sm:p-4">
              <p className="text-xs text-muted sm:text-sm">{name}</p>
              <p className="text-xl font-semibold sm:text-2xl">{sp.median === null ? "–" : `${minutesLabel(sp.median)}`}</p>
              <p className="text-[11px] text-muted sm:text-xs">median · {formatNumber(sp.sameDay)} dari {formatNumber(n)} orang di hari pertama</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="retensi" title="Retensi" desc="Pengguna yang mendaftar dalam 120 hari terakhir: berapa yang kembali belajar.">
        <div className="grid grid-cols-3 gap-3">
          {(
            [
              ["Hari ke-1", retention.d1],
              ["Hari ke-7 (±1)", retention.d7],
              ["Hari ke-30 (±2)", retention.d30],
            ] as const
          ).map(([name, [n, base]]) => (
            <div key={name} className="rounded-2xl bg-raised/60 p-3 sm:p-4">
              <p className="text-xs text-muted sm:text-sm">{name}</p>
              <p className="text-xl font-semibold sm:text-2xl">{base ? `${pct(n, base)}%` : "–"}</p>
              <p className="text-[11px] text-muted sm:text-xs">{formatNumber(n)} dari {formatNumber(base)}</p>
            </div>
          ))}
        </div>

        <h3 className="mb-1 mt-6 text-sm font-semibold">Kohort mingguan</h3>
        <p className="mb-3 text-xs text-muted">Baris = minggu mendaftar. Kolom = persentase yang aktif pada minggu ke-n setelahnya (M0 = minggu mendaftar).</p>
        <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
          <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-center text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-2 text-left font-semibold">Minggu daftar</th>
                <th className="py-1 font-semibold">Orang</th>
                {Array.from({ length: WEEKS }, (_, i) => (
                  <th key={i} className="py-1 font-semibold">M{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cohorts.map((c) => {
                const elapsed = Math.floor(diffDays(c.week, thisWeek) / 7);
                return (
                  <tr key={c.week}>
                    <td className="whitespace-nowrap py-1 pr-2 text-left font-medium">{shortDate(c.week)}</td>
                    <td className="tabular-nums text-muted">{c.size}</td>
                    {c.weeks.map((n, w) => {
                      if (w > elapsed || !c.size) return <td key={w} className="rounded-md bg-raised/40" />;
                      const p = pct(n, c.size);
                      return (
                        <td
                          key={w}
                          title={`${formatNumber(n)} dari ${formatNumber(c.size)} orang`}
                          className={cn("rounded-md py-1.5 font-semibold tabular-nums", p >= 55 ? "text-white" : "text-ink")}
                          style={{ background: `color-mix(in oklab, var(--primary-solid) ${Math.max(6, p)}%, var(--card))` }}
                        >
                          {p}%
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted">&quot;Aktif&quot; = membuka aplikasi (kunjungan tercatat) atau mendapat XP pada hari itu. Semua tanggal memakai WIB.</p>
      </Section>
    </div>
  );
}
