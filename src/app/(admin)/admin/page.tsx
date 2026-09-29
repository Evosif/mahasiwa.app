import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, CircleCheck, Flag, Ban, FileWarning, Hourglass, UserMinus } from "lucide-react";
import { internalIds, requireAdmin } from "@/lib/admin";
import { lifecycle } from "@/lib/admin-segments";
import { activeDays, ago, change, countByDay, lastDays, minutesAgo, parseRange, pct, series, shortDate, uniqueActive } from "@/lib/admin-stats";
import { campusShortName, resolveCampus } from "@/lib/campuses";
import { cn, formatNumber } from "@/lib/utils";
import { addDays, dayWIB, startOfDayWIB, todayWIB } from "@/lib/date";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { Report } from "@/models/Report";
import { TrendChart } from "./charts";
import { Feed, loadFeed } from "./feed";
import { AdminHeader, Kpi, KpiRow, RangePicker, Section, withRange } from "./ui";

export const metadata = { title: "Admin · Ringkasan" };
export const dynamic = "force-dynamic";

// Alamat lama dasbor bertab (/admin?tab=…) → halaman barunya
const OLD_TABS: Record<string, string> = { pengguna: "/admin/pengguna", fitur: "/admin/fitur", konten: "/admin/konten" };

/**
 * Ringkasan admin: angka utama, tren pengguna aktif, hal yang perlu ditindak, aktivitas & pendaftar terbaru.
 * Analisa lengkap ada di halaman masing-masing (menu admin di sidebar, ADMIN_NAV di src/lib/nav.ts).
 */
export default async function AdminHome({ searchParams }: { searchParams: Promise<{ tab?: string; rentang?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  if (params.tab && OLD_TABS[params.tab]) redirect(OLD_TABS[params.tab]);
  const range = parseRange(params.rentang);
  const today = todayWIB();
  const days = lastDays(range);
  const start = days[0];
  const prevStart = todayWIB(range * 2 - 1);
  const prevDays = lastDays(range * 2).slice(0, range);
  const startDate = startOfDayWIB(start);
  const stuckBefore = minutesAgo(30);
  // Data bersih: akun admin & uji tidak dihitung (lihat /admin/data)
  const exclude = await internalIds();
  const real = { _id: { $nin: exclude } };
  const byReal = { userId: { $nin: exclude } };

  const [totalUsers, onboarded, recent, active, latest, openReports, failed, stuck, banned, engagement, feed] = await Promise.all([
    User.countDocuments(real),
    User.countDocuments({ ...real, onboarded: true }),
    User.find({ ...real, createdAt: { $gte: startOfDayWIB(prevStart) } }).select("createdAt").lean(),
    activeDays({ since: [prevStart, todayWIB(29)].sort()[0], exclude }),
    User.find(real).sort({ createdAt: -1 }).limit(6).select("name email university universityCode createdAt avatarAt onboarded").lean(),
    Report.countDocuments({ resolvedAt: null }),
    Material.countDocuments({ ...byReal, status: "error", updatedAt: { $gte: startOfDayWIB(todayWIB(6)) } }),
    Material.countDocuments({ ...byReal, status: "processing", updatedAt: { $lt: stuckBefore } }),
    User.countDocuments({ bannedAt: { $ne: null } }),
    lifecycle(),
    loadFeed({ ...byReal, name: { $ne: "kunjungan" } }, 8),
  ]);
  let fading = 0;
  for (const e of engagement.values()) if (e.segment === "malas" || e.segment === "tidur") fading++;

  const signupDays = countByDay(recent.map((u) => dayWIB(u.createdAt)));
  const signupsNow = recent.filter((u) => u.createdAt >= startDate).length;
  const activeCount = new Map([...active.byDay].map(([d, set]) => [d, set.size]));
  const activeNow = uniqueActive(active.byDay, start);
  const activePrev = uniqueActive(active.byDay, prevStart, addDays(start, -1));

  const alerts = [
    { icon: Flag, label: "Laporan kesalahan belum ditangani", n: openReports, href: "/admin/laporan" },
    { icon: FileWarning, label: "Materi gagal diproses (7 hari)", n: failed, href: "/admin/konten#gagal" },
    { icon: Hourglass, label: "Materi macet diproses > 30 menit", n: stuck, href: "/admin/konten#gagal" },
    { icon: UserMinus, label: "Pengguna mulai malas / tertidur (≥ 8 hari tidak aktif)", n: fading, href: "/admin/risiko" },
    { icon: Ban, label: "Akun sedang diblokir", n: banned, href: "/admin/pengguna?status=diblokir", info: true },
  ].filter((a) => a.n > 0);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Ringkasan" desc={`Keadaan platform hari ini dan ${range} hari terakhir, tanpa ${exclude.length} akun admin & uji. Rincian ada di tiap menu admin.`}>
        <RangePicker range={range} href={withRange("/admin")} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Total pengguna" value={totalUsers} sub={`${pct(onboarded, totalUsers)}% selesai onboarding`} href="/admin/pengguna" />
        <Kpi label="Aktif hari ini" value={active.byDay.get(today)?.size ?? 0} sub={`7 hari ${formatNumber(uniqueActive(active.byDay, todayWIB(6)))} · 30 hari ${formatNumber(uniqueActive(active.byDay, todayWIB(29)))}`} trend={series(lastDays(14), activeCount)} />
        <Kpi label="Pengguna aktif" value={activeNow} delta={change(activeNow, activePrev)} sub={`${range} hari`} href="/admin/pertumbuhan" />
        <Kpi label="Pendaftar baru" value={signupsNow} delta={change(signupsNow, recent.length - signupsNow)} sub={`${range} hari`} trend={series(days, signupDays)} href="/admin/pertumbuhan" />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-3">
        <Section id="aktif" className="lg:col-span-2" title="Pengguna aktif per hari" desc="Membuka aplikasi atau mendapat XP pada hari itu. Garis abu = periode sebelumnya.">
          <TrendChart data={days.map((d) => ({ label: shortDate(d), value: activeCount.get(d) ?? 0 }))} compare={series(prevDays, activeCount)} unit="pengguna" />
        </Section>

        <Section id="perhatian" title="Perlu perhatian" desc="Hal yang sebaiknya ditindak.">
          {alerts.length === 0 ? (
            <p className="flex items-center gap-2.5 rounded-2xl bg-success-soft px-4 py-3.5 text-sm font-medium text-success">
              <CircleCheck className="size-5 shrink-0" strokeWidth={1.8} /> Semua aman, tidak ada yang perlu ditindak.
            </p>
          ) : (
            <ul className="-mx-2 space-y-1">
              {alerts.map((a) => (
                <li key={a.label}>
                  <Link href={a.href} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-raised">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", a.info ? "bg-raised text-muted" : "bg-danger-soft text-danger")}>
                      <a.icon className="size-[18px]" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1 text-sm leading-snug">{a.label}</span>
                    <b className="shrink-0 tabular-nums">{formatNumber(a.n)}</b>
                    <ChevronRight className="size-4 shrink-0 text-muted group-hover:text-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="aktivitas" title="Aktivitas terbaru" action={<Link href="/admin/aktivitas" className="text-sm font-semibold text-primary hover:underline">Semua aktivitas</Link>}>
          <Feed items={feed} />
        </Section>

        <Section id="terbaru" title="Pendaftar terbaru" action={<Link href="/admin/pengguna" className="text-sm font-semibold text-primary hover:underline">Semua pengguna</Link>}>
          <ul className="-my-1 divide-y divide-line">
            {latest.map((u) => {
              const campus = resolveCampus(u.universityCode, u.university);
              return (
                <li key={String(u._id)}>
                  <Link href={`/admin/pengguna/${u._id}`} className="group flex items-center gap-3 py-2.5">
                    <Avatar id={String(u._id)} name={u.name} v={u.avatarAt} className={cn("size-8 text-xs", avatarTone(String(u._id)))} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold group-hover:text-primary">{u.name}</span>
                      <span className="block truncate text-[13px] text-muted">{campus ? campusShortName(campus) : u.university || u.email}</span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-muted">
                      {ago(dayWIB(u.createdAt))}
                      {!u.onboarded && <span className="block text-danger">belum onboarding</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>
    </div>
  );
}
