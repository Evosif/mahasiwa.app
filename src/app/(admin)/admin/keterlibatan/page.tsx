import { internalIds, requireAdmin } from "@/lib/admin";
import { change, lastDays, parseRange, pct, shortDate } from "@/lib/admin-stats";
import { BOUNCE_SEC, DEVICE_LABEL, duration, sectionLabel } from "@/lib/usage";
import { formatNumber } from "@/lib/utils";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import { TrendChart } from "../charts";
import { AdminHeader, Empty, HBars, Kpi, KpiRow, RangePicker, Section, Table, withRange } from "../ui";

export const metadata = { title: "Admin · Keterlibatan" };
export const dynamic = "force-dynamic";

const BUCKETS: [number, string][] = [
  [BOUNCE_SEC, "< 30 detik (langsung keluar)"],
  [120, "30 detik – 2 menit"],
  [300, "2 – 5 menit"],
  [900, "5 – 15 menit"],
  [1800, "15 – 30 menit"],
  [3600, "30 – 60 menit"],
  [Infinity, "> 1 jam"],
];

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * Keterlibatan dari sesi (Visit, detak UsageTracker): berapa menit pengguna bertahan, berapa yang langsung keluar,
 * bagian mana yang menahan atau membuat mereka pergi, dan perangkat yang dipakai. Akun admin/uji tidak dihitung.
 */
export default async function EngagementPage({ searchParams }: { searchParams: Promise<{ rentang?: string }> }) {
  await requireAdmin();
  const range = parseRange((await searchParams).rentang);
  const days = lastDays(range);
  const prevDays = lastDays(range * 2).slice(0, range);
  const start = days[0];
  const exclude = await internalIds();

  const [all, first] = await Promise.all([
    Visit.find({ day: { $gte: prevDays[0] }, userId: { $nin: exclude } }).select("userId day activeSec views sections hits entry exit device pwa").lean(),
    Visit.findOne().sort({ startAt: 1 }).select("day").lean(),
  ]);
  const now = all.filter((v) => v.day >= start);
  const prev = all.filter((v) => v.day < start);

  // Waktu per pengguna per hari (dasar "berapa menit belajar sehari")
  const perUserDay = (list: typeof all) => {
    const map = new Map<string, number>();
    for (const v of list) map.set(`${v.userId}|${v.day}`, (map.get(`${v.userId}|${v.day}`) ?? 0) + v.activeSec);
    return map;
  };
  const userDays = perUserDay(now);
  const userDaysPrev = perUserDay(prev);
  const dailyAvg = new Map<string, number>();
  {
    const acc = new Map<string, number[]>();
    for (const [key, sec] of perUserDay(all)) {
      const day = key.split("|")[1];
      acc.set(day, [...(acc.get(day) ?? []), sec]);
    }
    for (const [day, secs] of acc) dailyAvg.set(day, Math.round(mean(secs) / 6) / 10); // menit, 1 desimal
  }
  const sessionsPerDay = new Map<string, number>();
  for (const v of all) sessionsPerDay.set(v.day, (sessionsPerDay.get(v.day) ?? 0) + 1);

  const users = new Set(now.map((v) => String(v.userId)));
  const durations = now.map((v) => v.activeSec);
  const bounces = now.filter((v) => v.activeSec < BOUNCE_SEC).length;
  const prevBounces = prev.filter((v) => v.activeSec < BOUNCE_SEC).length;
  const perDayNow = mean([...userDays.values()]);
  const perDayPrev = mean([...userDaysPrev.values()]);

  // Target harian dari onboarding (menit) vs waktu aktif pada hari mereka aktif
  const targets = new Map(
    (await User.find({ _id: { $in: [...users] } }).select("preferences.dailyMinutes").lean()).map((u) => [String(u._id), (u.preferences?.dailyMinutes ?? 20) * 60]),
  );
  let metTarget = 0;
  for (const [key, sec] of userDays) if (sec >= (targets.get(key.split("|")[0]) ?? 1200)) metTarget++;

  // Bagian: waktu, dibuka, masuk & keluar dari sini
  const sections = new Map<string, { sec: number; hits: number; entry: number; exit: number }>();
  const sec = (k: string) => sections.get(k) ?? (sections.set(k, { sec: 0, hits: 0, entry: 0, exit: 0 }), sections.get(k)!);
  for (const v of now) {
    for (const [k, n] of Object.entries((v.sections ?? {}) as unknown as Record<string, number>)) sec(k).sec += n;
    for (const [k, n] of Object.entries((v.hits ?? {}) as unknown as Record<string, number>)) sec(k).hits += n;
    if (v.entry) sec(v.entry).entry++;
    if (v.exit) sec(v.exit).exit++;
  }
  const sectionRows = [...sections].sort((a, b) => b[1].exit - a[1].exit || b[1].hits - a[1].hits);
  const totalSec = [...sections.values()].reduce((s, x) => s + x.sec, 0);

  const devices = new Map<string, { n: number; sec: number }>();
  for (const v of now) {
    const d = devices.get(v.device ?? "desktop") ?? { n: 0, sec: 0 };
    d.n++;
    d.sec += v.activeSec;
    devices.set(v.device ?? "desktop", d);
  }
  const pwa = now.filter((v) => v.pwa).length;

  const buckets = BUCKETS.map(([max, label], i) => ({
    label,
    value: durations.filter((d) => d < max && d >= (i ? BUCKETS[i - 1][0] : 0)).length,
  }));

  if (!all.length) {
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        <AdminHeader title="Keterlibatan" desc="Berapa lama pengguna bertahan dan di mana mereka pergi." />
        <Empty>Belum ada data sesi. Waktu aktif mulai dicatat saat pengguna (selain admin & akun uji) membuka aplikasi.</Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Keterlibatan" desc="Berapa lama pengguna bertahan, berapa yang langsung keluar, dan bagian mana yang membuat mereka pergi.">
        <RangePicker range={range} href={withRange("/admin/keterlibatan")} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Durasi sesi (median)" value={duration(median(durations))} sub={`rata-rata ${duration(mean(durations))} · ${formatNumber(now.length)} sesi`} />
        <Kpi label="Waktu belajar per hari" value={duration(perDayNow)} delta={change(Math.round(perDayNow), Math.round(perDayPrev))} sub="per pengguna, di hari ia aktif" />
        <Kpi
          label="Langsung keluar"
          value={`${pct(bounces, now.length)}%`}
          delta={prev.length ? change(pct(bounces, now.length), pct(prevBounces, prev.length)) : undefined}
          goodUp={false}
          sub={`sesi < ${BOUNCE_SEC} detik`}
        />
        <Kpi label="Capai target harian" value={`${pct(metTarget, userDays.size)}%`} sub="hari aktif yang memenuhi target menit onboarding" />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="menit" title="Menit belajar per pengguna per hari" desc="Rata-rata pengguna yang aktif hari itu. Garis abu = periode sebelumnya.">
          <TrendChart data={days.map((d) => ({ label: shortDate(d), value: dailyAvg.get(d) ?? 0 }))} compare={prevDays.map((d) => dailyAvg.get(d) ?? 0)} unit="menit" />
        </Section>
        <Section id="sesi" title="Sesi per hari" desc="Sesi baru dimulai bila jeda lebih dari 30 menit.">
          <TrendChart data={days.map((d) => ({ label: shortDate(d), value: sessionsPerDay.get(d) ?? 0 }))} compare={prevDays.map((d) => sessionsPerDay.get(d) ?? 0)} unit="sesi" />
        </Section>
        <Section id="durasi" title="Lama sesi" desc="Banyak sesi pendek = pengguna membuka lalu pergi. Cek bagian tempat mereka keluar di bawah.">
          <HBars share rows={buckets} />
        </Section>
        <Section id="waktu-bagian" title="Waktu dihabiskan di mana" desc={`Total ${duration(totalSec)} waktu aktif. Angka = menit.`}>
          <HBars
            share
            rows={[...sections]
              .map(([k, x]) => ({ label: sectionLabel(k), value: Math.round(x.sec / 60), key: k }))
              .filter((r) => r.value > 0)
              .sort((a, b) => b.value - a.value)
              .slice(0, 10)}
          />
        </Section>
      </div>

      <Section id="keluar" title="Tempat masuk & keluar" desc="Tingkat keluar = sesi yang berakhir di bagian ini ÷ berapa kali bagian ini dibuka. Tinggi di bagian inti (bab, kuis) = pengguna bingung atau bosan di sana.">
        <Table head={["Bagian", "Dibuka", "Masuk dari sini", "Keluar dari sini", "Tingkat keluar", "Waktu per kunjungan"]} minWidth={720}>
          {sectionRows.map(([k, x]) => {
            const rate = pct(x.exit, Math.max(x.hits, x.exit));
            return (
              <tr key={k}>
                <td className="font-semibold">{sectionLabel(k)}</td>
                <td className="tabular-nums text-muted">{formatNumber(x.hits)}</td>
                <td className="tabular-nums text-muted">{formatNumber(x.entry)}</td>
                <td className="tabular-nums">{formatNumber(x.exit)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-16 shrink-0 rounded-[4px] bg-raised">
                      <span className="block h-full rounded-[4px] bg-primary" style={{ width: `${rate}%` }} />
                    </span>
                    <span className="text-xs tabular-nums text-muted">{rate}%</span>
                  </div>
                </td>
                <td className="tabular-nums text-muted">{x.hits ? duration(x.sec / x.hits) : "–"}</td>
              </tr>
            );
          })}
        </Table>
      </Section>

      <Section id="perangkat" title="Perangkat" desc={`${pct(pwa, now.length)}% sesi dibuka dari aplikasi di layar utama (PWA).`}>
        <HBars
          share
          rows={[...devices]
            .map(([k, d]) => ({ label: DEVICE_LABEL[k] ?? k, value: d.n, key: k, note: `· ${duration(d.sec / d.n)}/sesi` }))
            .sort((a, b) => b.value - a.value)}
        />
      </Section>

      <p className="text-xs text-muted">
        Waktu aktif = tab terbuka dan ada gerakan/ketikan/gulir dalam 2 menit terakhir; tab yang ditinggal tidak dihitung. Akun admin & akun uji tidak dicatat.
        {first ? ` Dicatat sejak ${shortDate(first.day)}.` : ""}
      </p>
    </div>
  );
}
