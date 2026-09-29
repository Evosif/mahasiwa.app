import Link from "next/link";
import { isValidObjectId, Types } from "mongoose";
import { X } from "lucide-react";
import { internalIds, requireAdmin } from "@/lib/admin";
import { EVENT_GROUPS, minutesAgo, parseRange, type EventGroup, type Range } from "@/lib/admin-stats";
import { formatNumber } from "@/lib/utils";
import { todayWIB } from "@/lib/date";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Heatmap } from "../charts";
import { Feed, loadFeed } from "../feed";
import { AdminHeader, Kpi, KpiRow, Pager, RangePicker, Section, Segmented } from "../ui";

export const metadata = { title: "Admin · Aktivitas" };
export const dynamic = "force-dynamic";

const PER_PAGE = 40;
const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}.00`);

type Params = { rentang?: string; jenis?: string; pengguna?: string; hal?: string };

/** Filter Event untuk satu kelompok kejadian. */
function groupFilter(group: EventGroup | "semua") {
  if (group === "semua") return { name: { $ne: "kunjungan" } };
  if (group === "buka") return { name: /^buka:/ };
  return { name: { $in: [...EVENT_GROUPS[group].names] } };
}

/** Lacak aktivitas: siapa yang sedang online, kapan orang belajar (peta panas hari × jam), dan umpan aktivitas terbaru. */
export default async function ActivityPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const range = parseRange(params.rentang);
  const group: EventGroup | "semua" = params.jenis && params.jenis in EVENT_GROUPS ? (params.jenis as EventGroup) : "semua";
  const userId = params.pengguna && isValidObjectId(params.pengguna) ? params.pengguna : null;
  const page = Math.max(1, Math.floor(Number(params.hal)) || 1);
  const start = todayWIB(range - 1);

  const url = (p: { rentang?: Range; jenis?: string; pengguna?: string | null; hal?: number }) => {
    const q = new URLSearchParams();
    const r = p.rentang ?? range;
    const j = p.jenis ?? group;
    const u = p.pengguna === undefined ? userId : p.pengguna;
    if (r !== 30) q.set("rentang", String(r));
    if (j !== "semua") q.set("jenis", j);
    if (u) q.set("pengguna", u);
    if (p.hal && p.hal > 1) q.set("hal", String(p.hal));
    return "/admin/aktivitas" + (q.size ? "?" + q.toString() : "");
  };

  // Data bersih: akun admin & uji tidak dihitung (kecuali sedang melihat satu akun tertentu)
  const exclude = await internalIds();
  const byReal = { userId: { $nin: exclude } };
  const feedFilter = { ...groupFilter(group), ...(userId ? { userId: new Types.ObjectId(userId) } : byReal) };
  const [grid, totals, online, feed, count, who] = await Promise.all([
    // Waktu terakhir tiap kejadian (per pengguna × fitur × hari), WIB
    Event.aggregate<{ _id: { d: number; h: number }; n: number }>([
      { $match: { ...byReal, day: { $gte: start }, lastAt: { $ne: null }, name: { $ne: "kunjungan" } } },
      { $group: { _id: { d: { $isoDayOfWeek: { date: "$lastAt", timezone: "Asia/Jakarta" } }, h: { $hour: { date: "$lastAt", timezone: "Asia/Jakarta" } } }, n: { $sum: 1 } } },
    ]),
    Event.aggregate<{ total: number; users: number }>([
      { $match: { ...byReal, day: { $gte: start }, name: { $ne: "kunjungan" } } },
      { $group: { _id: null, total: { $sum: "$count" }, users: { $addToSet: "$userId" } } },
      { $project: { total: 1, users: { $size: "$users" } } },
    ]),
    Event.distinct("userId", { ...byReal, lastAt: { $gte: minutesAgo(15) } }),
    loadFeed(feedFilter, PER_PAGE, (page - 1) * PER_PAGE),
    Event.countDocuments({ lastAt: { $ne: null }, ...feedFilter }),
    userId ? User.findById(userId).select("name").lean() : null,
  ]);

  const values = WEEKDAYS.map(() => Array<number>(24).fill(0));
  for (const g of grid) values[g._id.d - 1][g._id.h] += g.n;
  const byHour = HOURS.map((_, h) => values.reduce((s, row) => s + row[h], 0));
  const byDay = values.map((row) => row.reduce((a, b) => a + b, 0));
  const peakHour = byHour.indexOf(Math.max(...byHour));
  const peakDay = byDay.indexOf(Math.max(...byDay));
  const hasGrid = grid.length > 0;
  const t = totals[0];
  const pages = Math.max(1, Math.ceil(count / PER_PAGE));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Aktivitas" desc="Lacak apa yang dilakukan pengguna dan kapan mereka belajar.">
        <RangePicker range={range} href={(r) => url({ rentang: r })} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Sedang online" value={online.length} sub="aktif 15 menit terakhir" />
        <Kpi label="Aktivitas tercatat" value={t?.total ?? 0} sub={`${formatNumber(t?.users ?? 0)} orang · ${range} hari`} />
        <Kpi label="Jam paling ramai" value={hasGrid ? HOURS[peakHour] : "–"} sub="WIB" />
        <Kpi label="Hari paling ramai" value={hasGrid ? ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][peakDay] : "–"} sub={`${range} hari terakhir`} />
      </KpiRow>

      <Section id="panas" title="Kapan pengguna belajar" desc="Jumlah aktivitas per hari & jam (WIB). Berguna untuk jadwal pengingat, promosi, dan perawatan server.">
        <Heatmap rows={WEEKDAYS} cols={HOURS} values={values} unit="aktivitas" />
      </Section>

      <Section
        id="umpan"
        title="Umpan aktivitas"
        desc={`${formatNumber(count)} catatan. Satu baris = satu jenis aktivitas seseorang dalam sehari (waktu = terakhir kali).`}
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Segmented
            label="Jenis aktivitas"
            current={group}
            items={[{ key: "semua", label: "Semua" }, ...Object.entries(EVENT_GROUPS).map(([key, g]) => ({ key, label: g.label }))].map((it) => ({
              ...it,
              href: url({ jenis: it.key, hal: 1 }),
            }))}
          />
          {userId && (
            <Link href={url({ pengguna: null, hal: 1 })} className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary">
              Hanya {who?.name ?? "pengguna ini"} <X className="size-3.5" aria-label="hapus filter" />
            </Link>
          )}
        </div>
        <Feed items={feed} showUser={!userId} empty="Tidak ada aktivitas untuk filter ini." />
        <Pager page={Math.min(page, pages)} pages={pages} href={(p) => url({ hal: p })} label="Halaman aktivitas" />
      </Section>
    </div>
  );
}
