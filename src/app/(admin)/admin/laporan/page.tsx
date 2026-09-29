import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ago } from "@/lib/admin-stats";
import { dayWIB, startOfDayWIB, todayWIB } from "@/lib/date";
import { formatNumber } from "@/lib/utils";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { Report } from "@/models/Report";
import { AdminHeader, Empty, Kpi, KpiRow, Pager, Pill, Section, Segmented } from "../ui";
import { ReportToggle } from "./ReportToggle";

export const metadata = { title: "Admin · Laporan" };
export const dynamic = "force-dynamic";

const PER_PAGE = 20;
const CATEGORY: Record<string, string> = { "salah-fakta": "Salah fakta", membingungkan: "Membingungkan", "kurang-lengkap": "Kurang lengkap", lainnya: "Lainnya" };
const STATUS = { baru: "Belum ditangani", selesai: "Selesai", semua: "Semua" } as const;
type Status = keyof typeof STATUS;

type Params = { status?: string; jenis?: string; hal?: string };

/** Kotak masuk "Laporkan kesalahan" (catatan bab, soal ujian; laporan lama soal Duel Ranked): baca, tindak, tandai selesai. */
export default async function ReportsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const status: Status = params.status && params.status in STATUS ? (params.status as Status) : "baru";
  const category = params.jenis && params.jenis in CATEGORY ? params.jenis : "semua";
  const url = (p: { status?: Status; jenis?: string; hal?: number }) => {
    const q = new URLSearchParams();
    const s = p.status ?? status;
    const j = p.jenis ?? category;
    if (s !== "baru") q.set("status", s);
    if (j !== "semua") q.set("jenis", j);
    if (p.hal && p.hal > 1) q.set("hal", String(p.hal));
    return "/admin/laporan" + (q.size ? "?" + q.toString() : "");
  };

  const statusFilter = status === "baru" ? { resolvedAt: null } : status === "selesai" ? { resolvedAt: { $ne: null } } : {};
  const filter = { ...statusFilter, ...(category !== "semua" ? { category } : {}) };
  const [open, week, done30, byCategory, total] = await Promise.all([
    Report.countDocuments({ resolvedAt: null }),
    Report.countDocuments({ createdAt: { $gte: startOfDayWIB(todayWIB(6)) } }),
    Report.countDocuments({ resolvedAt: { $gte: startOfDayWIB(todayWIB(29)) } }),
    Report.aggregate<{ _id: string; n: number }>([{ $match: statusFilter }, { $group: { _id: "$category", n: { $sum: 1 } } }]),
    Report.countDocuments(filter),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.hal)) || 1));
  const reports = await Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).lean();

  const [owners, titles] = await Promise.all([
    User.find({ _id: { $in: reports.map((r) => r.userId) } }).select("name").lean(),
    Material.find({ _id: { $in: reports.map((r) => r.materialId).filter(Boolean) } }).select("title").lean(),
  ]);
  const ownerName = new Map(owners.map((u) => [String(u._id), u.name]));
  const titleOf = new Map(titles.map((m) => [String(m._id), m.title]));
  const catCount = new Map(byCategory.map((c) => [c._id, c.n]));
  const topCategory = [...byCategory].sort((a, b) => b.n - a.n)[0];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <AdminHeader title="Laporan" desc={`Laporan "kesalahan" dari pengguna. Sering "salah fakta" = periksa prompt catatan & uji dengan scripts/eval.`} />

      <KpiRow>
        <Kpi label="Belum ditangani" value={open} />
        <Kpi label="Masuk 7 hari" value={week} />
        <Kpi label="Selesai 30 hari" value={done30} />
        <Kpi label="Jenis terbanyak" value={<span className="text-lg">{topCategory ? (CATEGORY[topCategory._id] ?? topCategory._id) : "–"}</span>} sub={topCategory ? `${formatNumber(topCategory.n)} laporan` : undefined} />
      </KpiRow>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Segmented label="Status" current={status} items={(Object.keys(STATUS) as Status[]).map((s) => ({ key: s, label: STATUS[s], href: url({ status: s, hal: 1 }) }))} />
        <Segmented
          label="Jenis"
          current={category}
          items={[{ key: "semua", label: "Semua jenis" }, ...Object.entries(CATEGORY).map(([key, label]) => ({ key, label: `${label} ${formatNumber(catCount.get(key) ?? 0)}` }))].map((it) => ({
            ...it,
            href: url({ jenis: it.key, hal: 1 }),
          }))}
        />
      </div>

      <Section id="daftar" title={STATUS[status]} desc={`${formatNumber(total)} laporan.`}>
        {reports.length === 0 ? (
          <Empty>{status === "baru" ? "Tidak ada laporan yang menunggu." : "Tidak ada laporan untuk filter ini."}</Empty>
        ) : (
          <ul className="space-y-3">
            {reports.map((r) => {
              const where =
                r.kind === "duel"
                  ? "Soal Duel Ranked (fitur sudah dihapus)"
                  : `${r.kind === "soal" ? `Soal ${(r.ref ?? 0) + 1}` : `Bab ${(r.ref ?? 0) + 1}`} · ${titleOf.get(String(r.materialId)) ?? "(materi dihapus)"}`;
              return (
                <li key={String(r._id)} className="rounded-2xl border-2 border-line p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Pill tone="danger">{CATEGORY[r.category ?? ""] ?? r.category}</Pill>
                    {r.fixRequested && <Pill tone="info">minta diperbaiki AI</Pill>}
                    <Link href={`/admin/pengguna/${r.userId}`} className="font-semibold text-ink hover:text-primary">{ownerName.get(String(r.userId)) ?? "(akun dihapus)"}</Link>
                    <span>· {ago(dayWIB(r.createdAt))}</span>
                  </div>
                  <p className="mt-2 truncate text-[13px] text-muted" title={where}>{where}</p>
                  {r.message ? <p className="mt-1 text-sm leading-relaxed [overflow-wrap:anywhere]">{r.message}</p> : <p className="mt-1 text-sm italic text-muted">Tanpa keterangan.</p>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted">{r.resolvedAt ? `Selesai ${ago(dayWIB(r.resolvedAt))}` : ""}</span>
                    <ReportToggle id={String(r._id)} resolved={!!r.resolvedAt} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pager page={page} pages={pages} href={(p) => url({ hal: p })} label="Halaman laporan" />
      </Section>
    </div>
  );
}
