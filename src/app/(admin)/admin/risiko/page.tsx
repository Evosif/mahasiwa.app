import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { internalIds, requireAdmin } from "@/lib/admin";
import { SEGMENTS, lifecycle, type Segment } from "@/lib/admin-segments";
import { ago, pct } from "@/lib/admin-stats";
import { BOUNCE_SEC, duration, sectionLabel } from "@/lib/usage";
import { cn, formatNumber } from "@/lib/utils";
import { todayWIB } from "@/lib/date";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { Visit } from "@/models/Visit";
import { AdminHeader, Empty, HBars, Kpi, KpiRow, Pill, Section, Table } from "../ui";

export const metadata = { title: "Admin · Risiko Berhenti" };
export const dynamic = "force-dynamic";

const BAR_TONE: Record<string, string> = { success: "bg-success", info: "bg-info", sun: "bg-sun", danger: "bg-danger" };

type Person = { _id: unknown; name: string; avatarAt?: number | null };

function PersonCell({ id, people }: { id: string; people: Map<string, Person> }) {
  const u = people.get(id);
  return (
    <Link href={`/admin/pengguna/${id}`} className="flex items-center gap-2.5 font-semibold hover:text-primary">
      <Avatar id={id} name={u?.name ?? "?"} v={u?.avatarAt} className={cn("size-8 text-xs", avatarTone(id))} />
      <span className="max-w-[200px] truncate">{u?.name ?? "(akun dihapus)"}</span>
    </Link>
  );
}

/**
 * Siapa yang mulai malas atau berhenti, dan tandanya: aktivitas menurun, streak putus, sering langsung keluar,
 * serta setelah berapa hari aktif orang biasanya berhenti. Segmen dari src/lib/admin-segments.ts; akun admin/uji tidak dihitung.
 */
export default async function RiskPage() {
  await requireAdmin();
  const [engagement, exclude] = await Promise.all([lifecycle(), internalIds()]);
  const entries = [...engagement];
  const total = entries.length;
  const bySegment = new Map<Segment, number>();
  for (const [, e] of entries) bySegment.set(e.segment, (bySegment.get(e.segment) ?? 0) + 1);

  // Aktivitas menurun: 14 hari sebelumnya ≥ 3 hari aktif, 14 hari terakhir turun setengah atau lebih
  const declining = entries
    .filter(([, e]) => e.prev14 >= 3 && e.now14 <= e.prev14 / 2)
    .sort((a, b) => b[1].prev14 - b[1].now14 - (a[1].prev14 - a[1].now14))
    .slice(0, 15);
  const comeback = entries.filter(([, e]) => e.gapBack >= 14).length;
  // Setelah berapa hari aktif pengguna yang sudah pergi berhenti
  const gone = entries.filter(([, e]) => e.segment === "tidur" || e.segment === "berhenti");
  const lifespan = [
    { label: "1 hari", test: (n: number) => n <= 1 },
    { label: "2–3 hari", test: (n: number) => n >= 2 && n <= 3 },
    { label: "4–7 hari", test: (n: number) => n >= 4 && n <= 7 },
    { label: "8–14 hari", test: (n: number) => n >= 8 && n <= 14 },
    { label: "Lebih dari 14 hari", test: (n: number) => n > 14 },
  ].map((b) => ({ label: b.label, value: gone.filter(([, e]) => b.test(e.days)).length }));
  const noFollow = entries.filter(([, e]) => e.segment === "tidak-lanjut").map(([id]) => id);

  const [broken, visits, uploadedNoFollow] = await Promise.all([
    User.find({ _id: { $nin: exclude }, streak: { $gte: 3 }, lastActiveDate: { $gte: todayWIB(7), $lte: todayWIB(2) } })
      .sort({ streak: -1 })
      .limit(15)
      .select("name avatarAt streak lastActiveDate")
      .lean(),
    Visit.aggregate<{ _id: unknown; n: number; bounce: number; sec: number; exits: string[] }>([
      { $match: { day: { $gte: todayWIB(29) }, userId: { $nin: exclude } } },
      { $group: { _id: "$userId", n: { $sum: 1 }, bounce: { $sum: { $cond: [{ $lt: ["$activeSec", BOUNCE_SEC] }, 1, 0] } }, sec: { $sum: "$activeSec" }, exits: { $push: "$exit" } } },
      { $match: { n: { $gte: 3 } } },
    ]),
    Material.distinct("userId", { userId: { $in: noFollow } }),
  ]);
  const bouncers = visits
    .filter((v) => v.bounce / v.n >= 0.5)
    .sort((a, b) => b.bounce - a.bounce)
    .slice(0, 15);
  const topExit = (exits: string[]) => {
    const c = new Map<string, number>();
    for (const e of exits) if (e) c.set(e, (c.get(e) ?? 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1])[0]?.[0];
  };

  const people = new Map(
    (await User.find({ _id: { $in: [...declining.map(([id]) => id), ...bouncers.map((b) => b._id)] } }).select("name avatarAt").lean()).map((u) => [String(u._id), u as Person]),
  );
  for (const u of broken) people.set(String(u._id), u as Person);
  const atRisk = (bySegment.get("malas") ?? 0) + (bySegment.get("tidur") ?? 0);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Risiko Berhenti" desc="Siapa yang mulai malas atau sudah berhenti, dan tanda-tandanya. Hubungi atau beri pengingat sebelum mereka hilang." />

      <KpiRow>
        <Kpi label="Berisiko berhenti" value={atRisk} sub={`${pct(atRisk, total)}% pengguna · mulai malas + tertidur`} href="/admin/pengguna?status=malas" />
        <Kpi label="Sudah berhenti" value={bySegment.get("berhenti") ?? 0} sub="> 30 hari tidak aktif" href="/admin/pengguna?status=berhenti" />
        <Kpi label="Streak baru putus" value={broken.length >= 15 ? "15+" : broken.length} sub="streak ≥ 3 hari, putus minggu ini" />
        <Kpi label="Kembali lagi" value={comeback} sub="aktif minggu ini setelah jeda ≥ 14 hari" />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-5">
        <Section id="segmen" className="lg:col-span-3" title="Segmen pengguna" desc={`${formatNumber(total)} pengguna yang sudah onboarding. Klik untuk melihat orangnya.`}>
          <ul className="-mx-2 space-y-1">
            {(Object.keys(SEGMENTS) as Segment[]).map((k) => {
              const n = bySegment.get(k) ?? 0;
              return (
                <li key={k}>
                  <Link href={`/admin/pengguna?status=${k}`} className="group block rounded-2xl px-2 py-2 transition-colors hover:bg-raised">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold group-hover:text-primary">{SEGMENTS[k].label}</p>
                        <p className="truncate text-xs text-muted">{SEGMENTS[k].desc}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {formatNumber(n)} <span className="text-xs font-normal text-muted">{pct(n, total)}%</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted" />
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-[4px] bg-raised">
                      <div className={cn("h-full rounded-[4px]", BAR_TONE[SEGMENTS[k].tone])} style={{ width: `${pct(n, total)}%`, minWidth: n ? 3 : 0 }} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section id="umur" className="lg:col-span-2" title="Berhenti setelah berapa hari aktif" desc="Pengguna tertidur & berhenti. Banyak di 1 hari = kesan pertama belum cukup kuat.">
          <HBars share rows={lifespan} empty="Belum ada pengguna yang berhenti." />
          {noFollow.length > 0 && (
            <p className="mt-4 rounded-2xl bg-sun-soft px-3.5 py-2.5 text-sm text-ink">
              Dari {formatNumber(noFollow.length)} pengguna yang tidak lanjut setelah hari pertama, hanya <b>{pct(uploadedNoFollow.length, noFollow.length)}%</b> sempat mengunggah materi.
            </p>
          )}
        </Section>
      </div>

      <Section id="menurun" title="Aktivitasnya menurun" desc="Hari aktif 14 hari terakhir turun setengah atau lebih dibanding 14 hari sebelumnya. Tanda awal mulai malas.">
        {declining.length === 0 ? (
          <Empty>Tidak ada pengguna yang aktivitasnya turun tajam.</Empty>
        ) : (
          <Table head={["Pengguna", "Hari aktif (14 hr lalu → 14 hr terakhir)", "Terakhir aktif", "Segmen"]} minWidth={620}>
            {declining.map(([id, e]) => (
              <tr key={id}>
                <td><PersonCell id={id} people={people} /></td>
                <td className="tabular-nums">
                  {e.prev14} → <b className="text-danger">{e.now14}</b>
                </td>
                <td className="whitespace-nowrap text-muted">{ago(e.last)}</td>
                <td><Pill tone={SEGMENTS[e.segment].tone}>{SEGMENTS[e.segment].label}</Pill></td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="streak" title="Streak baru putus" desc="Streak ≥ 3 hari yang putus dalam seminggu ini. Waktu terbaik untuk mengingatkan.">
          {broken.length === 0 ? (
            <Empty>Tidak ada streak panjang yang putus minggu ini.</Empty>
          ) : (
            <Table head={["Pengguna", "Streak", "Terakhir aktif"]} minWidth={380}>
              {broken.map((u) => (
                <tr key={String(u._id)}>
                  <td><PersonCell id={String(u._id)} people={people} /></td>
                  <td className="tabular-nums">{u.streak} hari</td>
                  <td className="whitespace-nowrap text-muted">{ago(u.lastActiveDate)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Section>
        <Section id="keluar" title="Sering langsung keluar" desc={`30 hari terakhir: ≥ 3 sesi dan separuhnya kurang dari ${BOUNCE_SEC} detik.`}>
          {bouncers.length === 0 ? (
            <Empty>Tidak ada pengguna yang sering langsung keluar.</Empty>
          ) : (
            <Table head={["Pengguna", "Sesi", "Langsung keluar", "Rata-rata", "Sering keluar di"]} minWidth={560}>
              {bouncers.map((b) => {
                const id = String(b._id);
                const exit = topExit(b.exits);
                return (
                  <tr key={id}>
                    <td><PersonCell id={id} people={people} /></td>
                    <td className="tabular-nums">{b.n}</td>
                    <td className="tabular-nums">{pct(b.bounce, b.n)}%</td>
                    <td className="whitespace-nowrap tabular-nums text-muted">{duration(b.sec / b.n)}</td>
                    <td className="whitespace-nowrap text-muted">{exit ? sectionLabel(exit) : "–"}</td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Section>
      </div>
    </div>
  );
}
