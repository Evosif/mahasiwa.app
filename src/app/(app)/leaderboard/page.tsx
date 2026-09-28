import Link from "next/link";
import { ChevronLeft, ChevronRight, Crown, Flame, Search, Swords, Trophy, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp, liveStreak, todayWIB } from "@/lib/xp";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui";
import { Avatar, avatarTone } from "@/components/Avatar";
import { CampusLogo } from "@/components/CampusLogo";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { campusShortName, matchesCampus, resolveCampus, type Campus } from "@/lib/campuses";
import { memo } from "@/lib/memo";
import { Mascot } from "@/components/Mascot";
import { ScopePicker } from "./ScopePicker";

export const metadata = { title: "Leaderboard" };
export const dynamic = "force-dynamic";

type Tab = "mahasiswa" | "kampus" | "kampus-saya";
type Metric = "minggu" | "semua" | "streak";
type StudentRow = { id: string; name: string; campus: string; xp: number; level: number; streak: number; avatarAt: number; rank: number };
type CampusGroup = { _id: { code?: string; name?: string }; xp: number; members: number };
type CampusRow = Campus & { xp: number; members: number; rank: number };

function boardUrl(tab: Tab, metric: Metric, query = "", page = 1) {
  const params = new URLSearchParams();
  if (tab !== "mahasiswa") params.set("tab", tab);
  if (metric === "semua" || (metric === "streak" && tab !== "kampus")) params.set("p", metric);
  if (tab === "kampus" && query) params.set("q", query);
  if (page > 1) params.set("hal", String(page));
  return "/leaderboard" + (params.size ? "?" + params.toString() : "");
}

const fmt = (n: number) => n.toLocaleString("id-ID");

function Controls({ tab, metric, query, campus }: { tab: Tab; metric: Metric; query: string; campus?: Campus }) {
  const scopes = [
    { value: boardUrl("mahasiswa", metric), label: "Semua Mahasiswa" },
    { value: boardUrl("kampus-saya", metric), label: campus ? "Kampus Saya · " + campusShortName(campus) : "Kampus Saya" },
    { value: boardUrl("kampus", metric), label: "Antarkampus" },
  ];
  const metrics = [
    { key: "minggu" as const, label: "7 Hari", icon: Zap },
    { key: "semua" as const, label: "Total", icon: Trophy },
    ...(tab === "kampus" ? [] : [{ key: "streak" as const, label: "Streak", icon: Flame }]),
  ];
  return (
    <div className="mb-5 flex flex-col gap-2.5 sm:flex-row">
      <ScopePicker value={boardUrl(tab, metric)} options={scopes} />
      <nav aria-label="Urutkan berdasarkan" className={cn("grid shrink-0 gap-1 rounded-2xl border-2 border-line bg-card p-1 sm:flex", metrics.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {metrics.map((item) => (
          <Link
            key={item.key}
            href={boardUrl(tab, item.key, query)}
            aria-current={metric === item.key ? "page" : undefined}
            className={cn(
              "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
              metric === item.key ? "bg-primary text-on-primary" : "text-muted hover:text-ink",
            )}
          >
            <item.icon className="size-4" /> {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Warna medali tiga teratas: emas, perak, perunggu. */
const medal: Record<number, { badge: string; crown: string }> = {
  1: { badge: "bg-sun text-on-primary", crown: "text-sun" },
  2: { badge: "bg-silver text-on-primary", crown: "text-silver" },
  3: { badge: "bg-bronze text-on-primary", crown: "text-bronze" },
};

type RowProps = { rank?: number; visual: React.ReactNode; name: string; sub: string; value: number; unit: string; mine?: boolean; pinned?: boolean; challenge?: string };

/** Satu baris peringkat berbentuk kartu. `pinned` dipakai di kartu "Peringkatmu". */
function RankRow({ rank, visual, name, sub, value, unit, mine, pinned, challenge }: RowProps) {
  const top = rank ? medal[rank] : undefined;
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-2xl border-2 px-3 py-3 sm:gap-4 sm:px-4",
        pinned ? "border-primary/40 bg-card" : mine ? "border-primary/60 bg-primary-soft" : "lift-quiet border-line bg-card",
      )}
    >
      <span className={cn("grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-2 text-sm font-bold tabular-nums", top?.badge ?? "bg-raised text-muted")}>
        {rank ? fmt(rank) : "—"}
      </span>
      {visual}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <span className={cn("truncate text-[15px] font-semibold", mine && "text-primary")}>{name}</span>
          {mine && <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-primary">Kamu</span>}
        </p>
        <p className="mt-0.5 truncate text-[11px] font-medium uppercase tracking-wider text-muted">{sub}</p>
      </div>
      {challenge && (
        <Link
          href={challenge}
          aria-label={`Tantang ${name} duel 1vs1`}
          title="Tantang duel 1vs1"
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-primary pointer-coarse:size-[44px]"
        >
          <Swords className="size-[18px]" strokeWidth={1.6} />
        </Link>
      )}
      <div className="shrink-0 text-right">
        <p className="flex items-center justify-end gap-1 text-lg font-bold leading-tight tabular-nums">
          {unit === "hari" && <Flame className="size-[18px] text-primary" fill="currentColor" aria-hidden />}
          {fmt(value)}
        </p>
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{unit}</p>
      </div>
      {top && <Crown className={cn("size-[18px] shrink-0 sm:size-5", top.crown)} fill="currentColor" aria-label={`Peringkat ${rank}`} />}
    </li>
  );
}

/** Kartu oranye di atas daftar: posisimu (atau kampusmu) plus satu kalimat penyemangat. */
function MyRankCard({ label, hint, children }: { label: string; hint: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="fade-up mb-5 rounded-3xl border-2 border-primary bg-primary-soft p-3 sm:p-4" style={{ animationDelay: "50ms" }}>
      <p className="mb-2.5 px-1 text-xs font-bold uppercase tracking-[0.12em] text-primary">{label}</p>
      <ol>{children}</ol>
      <p className="mt-2.5 px-1 text-xs text-muted">{hint}</p>
    </section>
  );
}

/** Kalimat penyemangat: berapa lagi untuk naik satu peringkat. */
function nextHint(rank: number | undefined, value: number, list: { rank: number; name: string; value: number }[], unit: "XP" | "hari") {
  if (rank === undefined) return unit === "hari" ? "Belajar hari ini untuk menyalakan streak-mu." : "Kumpulkan XP pertamamu untuk masuk papan peringkat.";
  if (rank === 1) return <>Kamu di puncak! Pertahankan posisimu.</>;
  const above = rank <= list.length ? list[rank - 2] : list[list.length - 1];
  if (!above) return "Terus belajar untuk naik peringkat.";
  const need = Math.max(1, above.value - value + 1);
  return <><b className="text-primary">{fmt(need)} {unit}</b> lagi untuk {rank <= list.length ? <>menyalip <b className="text-ink">{above.name}</b></> : `masuk ${list.length} besar`}.</>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-line bg-card/60 px-6 py-10 text-center text-sm text-muted">
      <Mascot pose="podium" className="mx-auto mb-2" />
      {children}
    </div>
  );
}

/** Berat (agregasi semua aktivitas), jadi dipanggil lewat memo 2 menit di halaman. */
async function campusRanking(weekly: boolean): Promise<CampusRow[]> {
  const groups = weekly
    ? await Activity.aggregate<CampusGroup>([
        { $match: { date: { $gte: todayWIB(6) } } },
        { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
        { $match: { xp: { $gt: 0 } } },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $match: { "user.onboarded": true } },
        { $group: {
          _id: { code: { $ifNull: ["$user.universityCode", ""] }, name: { $ifNull: ["$user.university", ""] } },
          xp: { $sum: "$xp" },
          members: { $sum: 1 },
        } },
      ])
    : await User.aggregate<CampusGroup>([
        { $match: { onboarded: true, xp: { $gt: 0 } } },
        { $group: {
          _id: { code: { $ifNull: ["$universityCode", ""] }, name: { $ifNull: ["$university", ""] } },
          xp: { $sum: "$xp" },
          members: { $sum: 1 },
        } },
      ]);

  const totals = new Map<string, Omit<CampusRow, "rank">>();
  for (const group of groups) {
    const campus = resolveCampus(group._id.code, group._id.name);
    if (!campus) continue;
    const current = totals.get(campus.code);
    totals.set(campus.code, {
      ...campus,
      xp: (current?.xp ?? 0) + group.xp,
      members: (current?.members ?? 0) + group.members,
    });
  }
  return [...totals.values()]
    .sort((a, b) => b.xp - a.xp || b.members - a.members || a.name.localeCompare(b.name, "id"))
    .map((campus, index) => ({ ...campus, rank: index + 1 }));
}

const studentFields = "name university xp streak lastActiveDate avatarAt";
type StudentDoc = { _id: unknown; name: string; university?: string | null; xp: number; streak: number; lastActiveDate?: string | null; avatarAt?: number | null };

/** Satu baris mahasiswa; `xp` bisa diganti XP 7 hari terakhir. */
function studentRow(user: StudentDoc, rank: number, xp = user.xp): StudentRow {
  return {
    id: String(user._id), name: user.name, campus: user.university ?? "", xp,
    level: levelFromXp(user.xp).level, streak: liveStreak(user), avatarAt: user.avatarAt ?? 0, rank,
  };
}

/** Gabungkan hasil agregasi XP mingguan (sudah terurut) dengan data mahasiswanya. */
function weeklyRows(agg: { _id: unknown; xp: number }[], users: StudentDoc[]): StudentRow[] {
  const byId = new Map(users.map((user) => [String(user._id), user]));
  return agg
    .flatMap((entry) => {
      const user = byId.get(String(entry._id));
      return user ? [{ user, xp: entry.xp }] : [];
    })
    .map(({ user, xp }, index) => studentRow(user, index + 1, xp));
}

async function globalStudentRanking(weekly: boolean): Promise<StudentRow[]> {
  if (weekly) {
    const agg = await Activity.aggregate<{ _id: unknown; xp: number }>([
      { $match: { date: { $gte: todayWIB(6) } } },
      { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
      { $match: { xp: { $gt: 0 } } },
      { $sort: { xp: -1, _id: 1 } },
      { $limit: TOP },
    ]);
    const users = await User.find({ _id: { $in: agg.map((entry) => entry._id) } }).select(studentFields).lean();
    return weeklyRows(agg, users);
  }
  const users = await User.find({ onboarded: true, xp: { $gt: 0 } }).sort({ xp: -1, createdAt: 1 }).limit(TOP).select(studentFields).lean();
  return users.map((user, index) => studentRow(user, index + 1));
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Filter mahasiswa satu kampus (termasuk akun lama yang hanya menyimpan nama kampus). */
function campusFilter(campus: Campus) {
  const hasUniqueName = resolveCampus(undefined, campus.name)?.code === campus.code;
  const namePattern = new RegExp("^\\s*" + campus.name.trim().split(/\s+/).map(escapeRegex).join("\\s+") + "\\s*$", "i");
  return hasUniqueName
    ? { onboarded: true, $or: [{ universityCode: campus.code }, { universityCode: { $in: ["", null] }, university: namePattern }] }
    : { onboarded: true, universityCode: campus.code };
}

async function ownCampusRanking(weekly: boolean, campus: Campus): Promise<StudentRow[]> {
  const users = await User.find(campusFilter(campus)).select(studentFields).lean();
  if (weekly) {
    if (!users.length) return [];
    const agg = await Activity.aggregate<{ _id: unknown; xp: number }>([
      { $match: { userId: { $in: users.map((user) => user._id) }, date: { $gte: todayWIB(6) } } },
      { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
      { $match: { xp: { $gt: 0 } } },
      { $sort: { xp: -1, _id: 1 } },
    ]);
    return weeklyRows(agg, users);
  }
  return users
    .filter((user) => user.xp > 0)
    .sort((a, b) => b.xp - a.xp || String(a._id).localeCompare(String(b._id)))
    .map((user, index) => studentRow(user, index + 1));
}

async function myWeeklyXp(userId: unknown) {
  const [row] = await Activity.aggregate<{ xp: number }>([
    { $match: { userId, date: { $gte: todayWIB(6) } } },
    { $group: { _id: null, xp: { $sum: "$xp" } } },
  ]);
  return row?.xp ?? 0;
}

/** Peringkat global walau di luar 100 besar. */
async function globalRank(weekly: boolean, xp: number) {
  if (xp <= 0) return undefined;
  if (!weekly) return (await User.countDocuments({ onboarded: true, xp: { $gt: xp } })) + 1;
  const [row] = await Activity.aggregate<{ n: number }>([
    { $match: { date: { $gte: todayWIB(6) } } },
    { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
    { $match: { xp: { $gt: xp } } },
    { $count: "n" },
  ]);
  return (row?.n ?? 0) + 1;
}

const TOP = 100; // papan global hanya menyimpan 100 besar
const PER_PAGE = 10;

/** Nomor halaman yang ditampilkan: awal, akhir, dan sekitar halaman aktif; celah jadi "…". */
function pageList(current: number, total: number) {
  const keep = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((n) => keep.add(n));
  const pages = [...keep].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return pages.flatMap((n, i) => (i && n - pages[i - 1] > 1 ? ["…" as const, n] : [n]));
}

function Pagination({ page, total, count, href }: { page: number; total: number; count: number; href: (page: number) => string }) {
  if (total <= 1) return null;
  const circle = "grid size-11 pointer-coarse:size-[44px] place-items-center rounded-full border-2 text-sm font-bold transition-colors";
  const idle = "border-line bg-card hover:border-primary/50";
  const off = "pointer-events-none border-line/60 text-muted/40";
  return (
    <nav aria-label="Halaman leaderboard" className="mt-6 flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <Link href={href(page - 1)} aria-label="Halaman sebelumnya" aria-disabled={page === 1} className={cn(circle, page === 1 ? off : idle)}><ChevronLeft className="size-4" /></Link>
        {pageList(page, total).map((n, i) => n === "…" ? (
          <span key={"gap" + i} className="w-6 text-center text-muted">…</span>
        ) : (
          <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={cn(circle, n === page ? "border-primary bg-primary text-on-primary" : idle)}>{n}</Link>
        ))}
        <Link href={href(page + 1)} aria-label="Halaman berikutnya" aria-disabled={page === total} className={cn(circle, page === total ? off : idle)}><ChevronRight className="size-4" /></Link>
      </div>
      <p className="text-xs text-muted">Menampilkan {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, count)} dari {fmt(count)}</p>
    </nav>
  );
}

const pageCount = (n: number) => Math.max(1, Math.ceil(n / PER_PAGE));
const pageSlice = <T,>(list: T[], page: number) => list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

/** Peringkat streak yang masih menyala (aktif hari ini atau kemarin). */
async function streakRanking(filter: Record<string, unknown> = { onboarded: true }, limit = TOP): Promise<StudentRow[]> {
  const users = await User.find({ ...filter, streak: { $gt: 0 }, lastActiveDate: { $in: [todayWIB(), todayWIB(1)] } })
    .sort({ streak: -1, xp: -1, _id: 1 }).limit(limit).select(studentFields).lean();
  return users.map((user, index) => studentRow(user, index + 1));
}

async function globalStreakRank(streak: number) {
  if (streak <= 0) return undefined;
  return (await User.countDocuments({ onboarded: true, streak: { $gt: streak }, lastActiveDate: { $in: [todayWIB(), todayWIB(1)] } })) + 1;
}

function StudentBoard({ rows, self, metric, campus, page, href }: { rows: StudentRow[]; self: Omit<StudentRow, "rank"> & { rank?: number }; metric: Metric; campus?: Campus; page: number; href: (page: number) => string }) {
  const streakMode = metric === "streak";
  const valueOf = (r: Omit<StudentRow, "rank">) => (streakMode ? r.streak : r.xp);
  const unit = streakMode ? "hari" : "XP";
  const total = pageCount(rows.length);
  const current = Math.min(page, total);
  const row = (r: Omit<StudentRow, "rank"> & { rank?: number }, pinned = false) => (
    <RankRow
      key={r.id + (pinned ? "-me" : "")}
      rank={r.rank}
      mine={r.id === self.id}
      pinned={pinned}
      challenge={r.id === self.id ? undefined : `/duel?lawan=${r.id}`}
      visual={<Avatar id={r.id} name={r.name} v={r.avatarAt} className={cn("size-10 text-base sm:size-11", avatarTone(r.id))} />}
      name={r.name}
      sub={`Level ${r.level}`}
      value={valueOf(r)}
      unit={unit}
    />
  );
  const hint = nextHint(self.rank, valueOf(self), rows.map((r) => ({ rank: r.rank, name: r.name, value: valueOf(r) })), streakMode ? "hari" : "XP");

  return (
    <>
      <MyRankCard label={campus ? "Peringkatmu di " + campusShortName(campus) : "Peringkatmu"} hint={hint}>{row(self, true)}</MyRankCard>
      {rows.length === 0 ? (
        <Empty>{streakMode ? "Belum ada streak yang menyala. Belajar hari ini dan jadilah yang pertama!" : campus ? "Belum ada teman sekampus yang mengumpulkan XP pada periode ini." : "Belum ada yang mengumpulkan XP pada periode ini. Jadilah yang pertama!"}</Empty>
      ) : (
        <>
          <ol className="stagger space-y-2.5">{pageSlice(rows, current).map((r) => row(r))}</ol>
          <Pagination page={current} total={total} count={rows.length} href={href} />
        </>
      )}
    </>
  );
}

function CampusBoard({ ranking, ownCampus, metric, query, page }: { ranking: CampusRow[]; ownCampus?: Campus; metric: Metric; query: string; page: number }) {
  const shown = ranking.filter((row) => matchesCampus(row, query));
  const total = pageCount(shown.length);
  const current = Math.min(page, total);
  const own = ranking.find((row) => row.code === ownCampus?.code);
  const row = (c: CampusRow | (Campus & { xp: number; members: number; rank?: number }), pinned = false) => (
    <RankRow
      key={c.code + (pinned ? "-me" : "")}
      rank={c.rank}
      mine={c.code === ownCampus?.code}
      pinned={pinned}
      visual={<CampusLogo name={c.name} domain={c.domain} className="size-10 rounded-full sm:size-11" />}
      name={c.name}
      sub={`${c.province} · ${fmt(c.members)} kontributor`}
      value={c.xp}
      unit="XP"
    />
  );

  return (
    <>
      {ownCampus ? (
        <MyRankCard label="Kampusmu" hint={nextHint(own?.rank, own?.xp ?? 0, ranking.map((c) => ({ rank: c.rank, name: campusShortName(c), value: c.xp })), "XP")}>
          {row(own ?? { ...ownCampus, xp: 0, members: 0 }, true)}
        </MyRankCard>
      ) : (
        <p className="mb-5 rounded-2xl border-2 border-dashed border-line px-4 py-3 text-sm text-muted">
          <Link href="/profil" className="font-semibold text-primary hover:underline">Pilih kampus di profil</Link> agar XP-mu ikut membawa nama kampusmu.
        </p>
      )}
      <form action="/leaderboard" method="get" role="search" className="mb-4 flex gap-2">
        <input type="hidden" name="tab" value="kampus" />
        {metric === "semua" && <input type="hidden" name="p" value="semua" />}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input name="q" type="search" defaultValue={query} placeholder="Cari kampus atau singkatannya" aria-label="Cari kampus atau singkatan" maxLength={80} className="h-12 w-full rounded-2xl border-2 border-line bg-card pl-11 pr-3 text-[16px] sm:text-sm outline-none transition focus:border-primary" />
        </div>
        <button type="submit" className="btn-3d shrink-0 rounded-2xl bg-primary px-5 text-sm font-semibold text-on-primary">Cari</button>
      </form>
      {shown.length === 0 ? (
        <Empty>{query ? "Belum ada kampus yang cocok dan mengumpulkan XP pada periode ini." : "Belum ada kampus yang mengumpulkan XP. Jadilah yang pertama!"}</Empty>
      ) : (
        <>
          <ol className="stagger space-y-2.5">{pageSlice(shown, current).map((c) => row(c))}</ol>
          <Pagination page={current} total={total} count={shown.length} href={(n) => boardUrl("kampus", metric, query, n)} />
        </>
      )}
      {query && (
        <p className="mt-4 text-center text-xs"><Link href={boardUrl("kampus", metric)} className="font-semibold text-primary hover:underline">Lihat semua kampus</Link></p>
      )}
    </>
  );
}

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ p?: string; tab?: string; q?: string; hal?: string }> }) {
  const me = await requireUser();
  const meId = String(me._id);
  const params = await searchParams;
  const tab: Tab = params.tab === "kampus" || params.tab === "kampus-saya" ? params.tab : "mahasiswa";
  const metric: Metric = params.p === "semua" ? "semua" : params.p === "streak" && tab !== "kampus" ? "streak" : "minggu";
  const weekly = metric === "minggu";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.floor(Number(params.hal)) || 1);
  const href = (n: number) => boardUrl(tab, metric, query, n);
  const ownCampus = resolveCampus(me.universityCode, me.university);
  const myXp = weekly ? await myWeeklyXp(me._id) : me.xp;
  const description = tab === "kampus"
    ? "Kampus mana yang paling rajin belajar? Bawa nama kampusmu ke puncak."
    : tab === "kampus-saya"
      ? "Lihat peringkatmu di antara teman satu kampus."
      : "Lihat peringkatmu di antara mahasiswa lain.";

  const self = {
    id: meId, name: me.name, campus: me.university ?? "", xp: myXp,
    level: levelFromXp(me.xp).level, streak: liveStreak(me), avatarAt: me.avatarAt ?? 0,
  };

  let board: React.ReactNode;
  if (tab === "kampus") {
    board = <CampusBoard ranking={await memo(`campus-ranking:${weekly}`, 2 * 60_000, () => campusRanking(weekly))} ownCampus={ownCampus} metric={metric} query={query} page={page} />;
  } else if (tab === "kampus-saya") {
    if (ownCampus) {
      const rows = metric === "streak" ? await streakRanking(campusFilter(ownCampus), 0) : await ownCampusRanking(weekly, ownCampus);
      board = <StudentBoard rows={rows} self={{ ...self, rank: rows.find((row) => row.id === meId)?.rank }} metric={metric} campus={ownCampus} page={page} href={href} />;
    } else {
      board = <Empty>Pilih kampus di <Link href="/profil" className="font-semibold text-primary hover:underline">profil</Link> untuk melihat peringkat teman sekampus.</Empty>;
    }
  } else if (metric === "streak") {
    const rows = await streakRanking();
    const rank = rows.find((row) => row.id === meId)?.rank ?? await globalStreakRank(self.streak);
    board = <StudentBoard rows={rows} self={{ ...self, rank }} metric={metric} page={page} href={href} />;
  } else {
    const rows = await globalStudentRanking(weekly);
    const rank = rows.find((row) => row.id === meId)?.rank ?? await globalRank(weekly, myXp);
    board = <StudentBoard rows={rows} self={{ ...self, rank }} metric={metric} page={page} href={href} />;
  }

  return (
    <div className="mx-auto max-w-[880px]">
      <PageHeader title="Leaderboard" description={description} />
      <Controls tab={tab} metric={metric} query={query} campus={ownCampus} />
      {board}
    </div>
  );
}
