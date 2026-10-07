import Link from "next/link";
import { Download, Search } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { USER_SORTS, USER_STATUS, parseSort, parseStatus, userFilter, type UserSort, type UserStatus } from "@/lib/admin-users";
import { levelFromXp, liveStreak } from "@/lib/xp";
import { campusShortName, resolveCampus } from "@/lib/campuses";
import { banActive } from "@/lib/moderation";
import { ago } from "@/lib/admin-stats";
import { cn, formatNumber } from "@/lib/utils";
import { dayWIB, todayWIB } from "@/lib/date";
import { isAdmin } from "@/lib/admin";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { Event } from "@/models/Event";
import { SEGMENTS, lifecycle } from "@/lib/admin-segments";
import { duration } from "@/lib/usage";
import { Visit } from "@/models/Visit";
import { AdminHeader, Empty, Pager, Pill, Section, Segmented, Table } from "../ui";
import { LineInput } from "@/components/LineInput";
import { LinkSelect } from "../LinkSelect";

export const metadata = { title: "Admin · Pengguna" };
export const dynamic = "force-dynamic";

const PER_PAGE = 25;

type Params = { q?: string; status?: string; urut?: string; hal?: string };

/** Kelola pengguna: cari, saring menurut status, urutkan, ekspor CSV. Klik baris untuk detail & tindakan (blokir, dll.). */
export default async function UsersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  const status = parseStatus(params.status);
  const sort = parseSort(params.urut);

  const url = (p: { status?: UserStatus; urut?: UserSort; hal?: number }) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    const st = p.status ?? status;
    const so = p.urut ?? sort;
    if (st !== "semua") s.set("status", st);
    if (so !== "baru") s.set("urut", so);
    if (p.hal && p.hal > 1) s.set("hal", String(p.hal));
    return "/admin/pengguna" + (s.size ? "?" + s.toString() : "");
  };

  const statuses = Object.keys(USER_STATUS) as UserStatus[];
  const [filter, counts, engagement] = await Promise.all([
    userFilter(status, q),
    Promise.all(statuses.map(async (s) => User.countDocuments(await userFilter(s, q)))),
    lifecycle(),
  ]);
  const total = counts[statuses.indexOf(status)];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.hal)) || 1));

  const users = await User.find(filter)
    .sort(USER_SORTS[sort].sort)
    .skip((page - 1) * PER_PAGE)
    .limit(PER_PAGE)
    .select("name email university universityCode xp streak lastActiveDate createdAt avatarAt onboarded bannedAt bannedUntil hideFromBoard internal")
    .lean();
  const ids = users.map((u) => u._id);
  const [materials, quizzes, visits, time] = await Promise.all([
    Material.aggregate<{ _id: unknown; n: number }>([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", n: { $sum: 1 } } }]),
    QuizAttempt.aggregate<{ _id: unknown; n: number }>([{ $match: { userId: { $in: ids } } }, { $group: { _id: "$userId", n: { $sum: 1 } } }]),
    Event.aggregate<{ _id: unknown; day: string }>([{ $match: { userId: { $in: ids }, name: "kunjungan" } }, { $group: { _id: "$userId", day: { $max: "$day" } } }]),
    Visit.aggregate<{ _id: unknown; n: number }>([{ $match: { userId: { $in: ids }, day: { $gte: todayWIB(6) } } }, { $group: { _id: "$userId", n: { $sum: "$activeSec" } } }]),
  ]);
  const count = (list: { _id: unknown; n: number }[]) => new Map(list.map((x) => [String(x._id), x.n]));
  const mats = count(materials);
  const quiz = count(quizzes);
  const lastVisit = new Map(visits.map((v) => [String(v._id), v.day]));
  const minutes = count(time);
  const exportHref = `/api/admin/pengguna/ekspor?${new URLSearchParams({ status, ...(q ? { q } : {}) }).toString()}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Pengguna" desc="Cari, saring, dan kelola akun. Buka satu pengguna untuk melihat aktivitasnya atau memblokir.">
        <a href={exportHref} download className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-[13px] font-semibold transition-colors hover:border-primary/50 pointer-coarse:h-11">
          <Download className="size-4" strokeWidth={1.8} /> Ekspor CSV
        </a>
      </AdminHeader>

      <Section id="daftar" title={USER_STATUS[status] === "Semua" ? "Semua pengguna" : USER_STATUS[status]} desc={`${formatNumber(total)} akun${q ? ` cocok dengan "${q}"` : ""}.`}>
        <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <LinkSelect
            label="Status pengguna"
            value={status}
            className="lg:w-60 lg:shrink-0"
            options={statuses.map((s, i) => ({ value: s, label: `${USER_STATUS[s]} (${formatNumber(counts[i])})`, href: url({ status: s, hal: 1 }) }))}
          />
          <form action="/admin/pengguna" method="get" role="search" className="flex min-w-0 flex-1 gap-2">
            {status !== "semua" && <input type="hidden" name="status" value={status} />}
            {sort !== "baru" && <input type="hidden" name="urut" value={sort} />}
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <LineInput
                name="q"
                defaultValue={q}
                placeholder="Cari nama, email, atau kampus"
                aria-label="Cari pengguna"
                enterKeyHint="search"
                submitOnEnter
                className="h-11 leading-11 w-full rounded-2xl border-2 border-line bg-paper/60 pl-11 pr-3 text-[16px] outline-none transition-colors focus:border-primary sm:text-sm"
              />
            </div>
            <button type="submit" className="btn-3d shrink-0 rounded-2xl bg-primary px-5 text-sm font-semibold text-on-primary">Cari</button>
          </form>
          <Segmented label="Urutkan" current={sort} items={(Object.keys(USER_SORTS) as UserSort[]).map((k) => ({ key: k, label: USER_SORTS[k].label, href: url({ urut: k, hal: 1 }) }))} />
        </div>

        {users.length === 0 ? (
          <Empty>Tidak ada pengguna yang cocok.</Empty>
        ) : (
          <Table head={["Pengguna", "Status", "Kampus", "Level", "Streak", "Materi", "Kuis", "Waktu 7 hr", "Terakhir aktif", "Bergabung"]} minWidth={1080}>
            {users.map((u) => {
              const id = String(u._id);
              const campus = resolveCampus(u.universityCode, u.university);
              const last = [lastVisit.get(id), u.lastActiveDate].filter(Boolean).sort().pop();
              const seg = engagement.get(id)?.segment;
              const tone = seg ? SEGMENTS[seg].tone : "muted";
              return (
                <tr key={id} className="transition-colors hover:bg-raised/50">
                  <td>
                    <Link href={`/admin/pengguna/${id}`} className="flex items-center gap-2.5">
                      <Avatar id={id} name={u.name} v={u.avatarAt} className={cn("size-8 text-xs", avatarTone(id))} />
                      <span className="min-w-0">
                        <span className="block max-w-[200px] truncate font-semibold hover:text-primary">{u.name}</span>
                        <span className="block max-w-[200px] truncate text-xs text-muted">{u.email}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <span className="flex flex-wrap gap-1">
                      {banActive(u) && <Pill tone="danger">Diblokir</Pill>}
                      {u.hideFromBoard && <Pill tone="sun">Disembunyikan</Pill>}
                      {!u.onboarded && <Pill tone="muted">Belum onboarding</Pill>}
                      {(u.internal || isAdmin(u.email)) && <Pill tone="info">{isAdmin(u.email) ? "Admin" : "Akun uji"}</Pill>}
                      {!banActive(u) && seg && <Pill tone={tone}>{SEGMENTS[seg].label}</Pill>}
                    </span>
                  </td>
                  <td className="max-w-[150px] truncate text-muted" title={u.university ?? ""}>{campus ? campusShortName(campus) : u.university || "–"}</td>
                  <td className="whitespace-nowrap tabular-nums">
                    {levelFromXp(u.xp).level} <span className="text-xs text-muted">({formatNumber(u.xp)} XP)</span>
                  </td>
                  <td className="tabular-nums">{liveStreak(u)}</td>
                  <td className="tabular-nums">{mats.get(id) ?? 0}</td>
                  <td className="tabular-nums">{quiz.get(id) ?? 0}</td>
                  <td className="whitespace-nowrap tabular-nums text-muted">{minutes.get(id) ? duration(minutes.get(id)!) : "–"}</td>
                  <td className="whitespace-nowrap text-muted">{ago(last)}</td>
                  <td className="whitespace-nowrap text-muted">{ago(dayWIB(u.createdAt))}</td>
                </tr>
              );
            })}
          </Table>
        )}
        <Pager page={page} pages={pages} href={(p) => url({ hal: p })} label="Halaman pengguna" />
      </Section>
    </div>
  );
}
