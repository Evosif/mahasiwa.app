import Link from "next/link";
import { ChevronLeft, ChevronRight, Crown, Flame, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { BOARD_USERS, levelFromXp, liveStreak, xpRank } from "@/lib/xp";
import { cn, escapeRegex, formatNumber } from "@/lib/utils";
import { PageBand } from "@/components/PageBand";
import { FlatIcon } from "@/components/FlatIcon";
import { LineInput } from "@/components/LineInput";
import { Avatar, avatarTone } from "@/components/Avatar";
import { CampusLogo } from "@/components/CampusLogo";
import { User } from "@/models/User";
import { Activity } from "@/models/Activity";
import { campusShortName, matchesCampus, resolveCampus, type Campus } from "@/lib/campuses";
import { memo } from "@/lib/memo";
import { todayWIB } from "@/lib/date";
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

function Controls({ tab, metric, query, campus }: { tab: Tab; metric: Metric; query: string; campus?: Campus }) {
  const scopes = [
    { value: boardUrl("mahasiswa", metric), label: "Semua Mahasiswa" },
    { value: boardUrl("kampus-saya", metric), label: campus ? "Kampus Saya · " + campusShortName(campus) : "Kampus Saya" },
    { value: boardUrl("kampus", metric), label: "Antarkampus" },
  ];
  const metrics = [
    { key: "minggu" as const, label: "7 Hari", icon: "bolt" as const },
    { key: "semua" as const, label: "Total", icon: "trophy" as const },
    ...(tab === "kampus" ? [] : [{ key: "streak" as const, label: "Streak", icon: "flame" as const }]),
  ];
  return (
    <div className="mb-5 flex flex-col gap-2.5 sm:flex-row">
      <ScopePicker value={boardUrl(tab, metric)} options={scopes} />
      {/* tab segmen flat: yang aktif = kartu putih dengan alas tipis, ikon flat berwarna tetap terlihat */}
      <nav aria-label="Urutkan berdasarkan" className={cn("grid shrink-0 gap-1 rounded-2xl bg-raised p-1 sm:flex", metrics.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {metrics.map((item) => (
          <Link
            key={item.key}
            href={boardUrl(tab, item.key, query)}
            aria-current={metric === item.key ? "page" : undefined}
            className={cn(
              "press flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition-colors pointer-coarse:min-h-11",
              metric === item.key ? "bg-card text-ink shadow-[0_2px_0_var(--line)]" : "text-muted hover:text-ink",
            )}
          >
            <FlatIcon name={item.icon} className="size-5" /> {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Warna medali tiga teratas: emas, perak, perunggu. */
const medal: Record<number, { badge: string; ring: string }> = {
  1: { badge: "bg-sun text-on-primary", ring: "ring-sun" },
  2: { badge: "bg-silver text-on-primary", ring: "ring-silver" },
  3: { badge: "bg-bronze text-on-primary", ring: "ring-bronze" },
};

/** Nilai + satuan; streak diberi ikon api. */
function Score({ value, unit, className }: { value: number; unit: string; className?: string }) {
  return (
    <p className={cn("flex items-baseline justify-end gap-1 font-bold tabular-nums", className)}>
      {unit === "hari" && <Flame className="size-4 self-center text-primary" fill="currentColor" aria-hidden />}
      {formatNumber(value)}
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{unit}</span>
    </p>
  );
}

type Entry = {
  key: string;
  rank?: number;
  /** Avatar/logo dengan ukuran & kelas tambahan (cincin medali di podium). */
  visual: (className: string) => React.ReactNode;
  name: string;
  sub: string;
  /** Versi pendek untuk kolom podium yang sempit (mis. singkatan kampus). */
  podiumName?: string;
  podiumSub?: string;
  value: number;
  unit: string;
  mine?: boolean;
};

/** Satu baris peringkat (peringkat 4 ke bawah, atau hasil pencarian). */
function RankRow({ entry: e }: { entry: Entry }) {
  const top = e.rank ? medal[e.rank] : undefined;
  return (
    <li className={cn("flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-5", e.mine && "bg-primary-soft")}>
      <span className={cn("grid h-8 min-w-8 shrink-0 place-items-center rounded-full px-1.5 text-sm font-bold tabular-nums", top ? top.badge : "text-muted")}>
        {e.rank ? formatNumber(e.rank) : "—"}
      </span>
      {e.visual("size-10 text-base")}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <span className={cn("truncate text-[15px] font-semibold", e.mine && "text-primary")}>{e.name}</span>
          {e.mine && <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-primary">Kamu</span>}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">{e.sub}</p>
      </div>
      <Score value={e.value} unit={e.unit} className="shrink-0 text-base" />
    </li>
  );
}

/** Balok podium flat: emas (amber), perak, perunggu; tiap balok punya bibir atas yang lebih gelap. */
const STEP: Record<number, { order: string; height: string; avatar: string; tone: string }> = {
  1: { order: "order-2", height: "h-24 sm:h-28", avatar: "size-16 text-2xl sm:size-20", tone: "amber" },
  2: { order: "order-1", height: "h-16 sm:h-20", avatar: "size-12 text-lg sm:size-14", tone: "silver" },
  3: { order: "order-3", height: "h-12 sm:h-14", avatar: "size-12 text-lg sm:size-14", tone: "bronze" },
};

/** Tiga besar di atas podium (#2 kiri, #1 tengah, #3 kanan); urutan DOM tetap 1-2-3 untuk pembaca layar. */
function Podium({ entries }: { entries: Entry[] }) {
  return (
    <section aria-label="Tiga besar" className="mb-5 rounded-3xl border-2 border-line bg-card px-3 pt-5 sm:px-10 sm:pt-7">
      <ol className="stagger grid grid-cols-3 items-end gap-2 sm:gap-5">
        {[1, 2, 3].map((rank) => {
          const e = entries.find((entry) => entry.rank === rank);
          const step = STEP[rank];
          return (
            <li key={rank} className={cn("flex min-w-0 flex-col items-center text-center", step.order)}>
              {e ? (
                <>
                  {rank === 1 && <Crown className="mb-1 size-6 text-sun" fill="currentColor" aria-hidden />}
                  {e.visual(cn(step.avatar, "ring-[3px] ring-offset-2 ring-offset-card", medal[rank].ring))}
                  <p className={cn("mt-2.5 w-full truncate px-1 text-sm font-semibold sm:text-[15px]", e.mine && "text-primary")} title={e.name}>{e.podiumName ?? e.name}</p>
                  <p className="w-full truncate px-1 text-[11px] text-muted sm:text-xs">{e.podiumSub ?? e.sub}</p>
                  <Score value={e.value} unit={e.unit} className={cn("mt-1 justify-center", rank === 1 ? "text-lg" : "text-base")} />
                  <div className="mt-1 flex h-7 items-center">
                    {e.mine && <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">Kamu</span>}
                  </div>
                </>
              ) : (
                <>
                  <span className={cn("grid place-items-center rounded-full border-2 border-dashed border-line text-muted", step.avatar)}>?</span>
                  <p className="mb-8 mt-2.5 text-xs text-muted">Belum ada</p>
                </>
              )}
              <div
                className={cn("mt-2 grid w-full place-items-center rounded-t-2xl", step.height)}
                style={{ background: `var(--flat-${step.tone})`, boxShadow: `inset 0 8px 0 var(--flat-${step.tone}-deep)` }}
              >
                <span
                  className="font-display text-2xl font-bold tabular-nums text-white sm:text-3xl"
                  style={{ textShadow: `0 2px 0 var(--flat-${step.tone}-deep)` }}
                  aria-hidden
                >
                  {rank}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Kartu posisimu (atau kampusmu): peringkat, nilai, dan berapa lagi untuk naik satu peringkat. Bukan salinan baris daftar. */
function MyRankCard({ label, rank, value, unit, list, emptyHint }: { label: string; rank?: number; value: number; unit: "XP" | "hari"; list: { name: string; value: number }[]; emptyHint?: string }) {
  let hint: React.ReactNode;
  let progress: number | undefined;
  if (rank === undefined) hint = emptyHint ?? (unit === "hari" ? "Belajar hari ini untuk menyalakan streak-mu." : "Kumpulkan XP pertamamu untuk masuk papan peringkat.");
  else if (rank === 1) hint = "Kamu di puncak! Pertahankan posisimu.";
  else {
    const inList = rank <= list.length;
    const above = inList ? list[rank - 2] : list[list.length - 1];
    if (!above) hint = "Terus belajar untuk naik peringkat.";
    else {
      const need = Math.max(1, above.value - value + 1);
      progress = value / (value + need);
      hint = <><b className="text-ink">{formatNumber(need)} {unit}</b> lagi untuk {inList ? <>menyalip <b className="text-ink">{above.name}</b></> : `masuk ${list.length} besar`}</>;
    }
  }
  // Gaya meteran Dashboard: angka peringkat, judul + nilai, bilah tebal menuju peringkat di atasnya, petunjuk
  return (
    <section className="fade-up mb-5 flex items-center gap-4 rounded-3xl border-2 border-line bg-card px-4 py-4 sm:px-5" style={{ animationDelay: "50ms" }}>
      <div className="grid h-14 min-w-14 shrink-0 place-items-center rounded-2xl bg-primary-soft px-2 font-display text-xl font-bold tabular-nums text-primary sm:h-16 sm:min-w-16 sm:text-2xl">
        {rank ? "#" + formatNumber(rank) : "—"}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate font-bold">{label}</p>
          <Score value={value} unit={unit} className="shrink-0 text-[15px]" />
        </div>
        {progress !== undefined && (
          <div
            role="progressbar"
            aria-label={`Menuju peringkat ${rank! - 1}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="mt-2 h-4 overflow-hidden rounded-full bg-raised"
          >
            <div className="meter-fill bar-grow relative h-full rounded-full" style={{ width: `${Math.max(progress * 100, 6)}%`, background: "var(--flat-amber)" }} />
          </div>
        )}
        <p className="mt-1.5 text-[13px] text-muted">{hint}</p>
      </div>
    </section>
  );
}

/** Podium tiga besar (halaman 1) + daftar sisanya. */
function Board({ entries, podium }: { entries: Entry[]; podium: boolean }) {
  const rest = podium ? entries.filter((e) => !e.rank || e.rank > 3) : entries;
  return (
    <>
      {podium && <Podium entries={entries} />}
      {rest.length > 0 && (
        <ol className="stagger divide-y-2 divide-line overflow-hidden rounded-3xl border-2 border-line bg-card">
          {rest.map((e) => <RankRow key={e.key} entry={e} />)}
        </ol>
      )}
    </>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    // tanpa maskot: Maha sudah ada di pita kepala (satu maskot per layar)
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-10 text-center text-sm text-muted">
      <FlatIcon name="trophy" className="mb-3 size-14" />
      <p className="max-w-sm">{children}</p>
    </div>
  );
}

/**
 * XP 7 hari terakhir per pengguna yang tampil di papan (aturan sama dengan tab Total). Disaring SEBELUM diurutkan &
 * dipotong, supaya akun diblokir/disembunyikan tidak memakan jatah 100 besar atau ikut dihitung di peringkat.
 * Hanya kolom yang dipakai yang diambil dari users (foto profil tidak ikut terbaca).
 */
const weeklyXpStages = (userFields: Record<string, 1> = { _id: 1 }) => [
  { $match: { date: { $gte: todayWIB(6) } } },
  { $group: { _id: "$userId", xp: { $sum: "$xp" } } },
  { $match: { xp: { $gt: 0 } } },
  // localField/foreignField tidak boleh digabung dengan pipeline (Mongo menolak: FailedToParse),
  // jadi saring penggunanya di pipeline lewat let + $expr.
  {
    $lookup: {
      from: "users",
      let: { uid: "$_id" },
      pipeline: [{ $match: { $expr: { $eq: ["$_id", "$$uid"] }, ...BOARD_USERS } }, { $project: userFields }],
      as: "user",
    },
  },
  { $unwind: "$user" },
];

/** Berat (agregasi semua aktivitas), jadi dipanggil lewat memo 2 menit di halaman. */
async function campusRanking(weekly: boolean): Promise<CampusRow[]> {
  const groups = weekly
    ? await Activity.aggregate<CampusGroup>([
        ...weeklyXpStages({ universityCode: 1, university: 1 }),
        { $group: {
          _id: { code: { $ifNull: ["$user.universityCode", ""] }, name: { $ifNull: ["$user.university", ""] } },
          xp: { $sum: "$xp" },
          members: { $sum: 1 },
        } },
      ])
    : await User.aggregate<CampusGroup>([
        { $match: { ...BOARD_USERS, xp: { $gt: 0 } } },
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
      ...weeklyXpStages(),
      { $sort: { xp: -1, _id: 1 } },
      { $limit: TOP },
      { $project: { xp: 1 } },
    ]);
    const users = await User.find({ _id: { $in: agg.map((entry) => entry._id) } }).select(studentFields).lean();
    return weeklyRows(agg, users);
  }
  const users = await User.find({ ...BOARD_USERS, xp: { $gt: 0 } }).sort({ xp: -1, createdAt: 1 }).limit(TOP).select(studentFields).lean();
  return users.map((user, index) => studentRow(user, index + 1));
}

/** Filter mahasiswa satu kampus (termasuk akun lama yang hanya menyimpan nama kampus). */
function campusFilter(campus: Campus) {
  const hasUniqueName = resolveCampus(undefined, campus.name)?.code === campus.code;
  const namePattern = new RegExp("^\\s*" + campus.name.trim().split(/\s+/).map(escapeRegex).join("\\s+") + "\\s*$", "i");
  return hasUniqueName
    ? { ...BOARD_USERS, $or: [{ universityCode: campus.code }, { universityCode: { $in: ["", null] }, university: namePattern }] }
    : { ...BOARD_USERS, universityCode: campus.code };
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
  if (!weekly) return (await xpRank(xp)).rank;
  const [row] = await Activity.aggregate<{ n: number }>([
    ...weeklyXpStages(),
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
      <p className="text-xs text-muted">Menampilkan {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, count)} dari {formatNumber(count)}</p>
    </nav>
  );
}

const pageCount = (n: number) => Math.max(1, Math.ceil(n / PER_PAGE));
const pageSlice = <T,>(list: T[], page: number) => list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

/** Peringkat streak yang masih menyala (aktif hari ini atau kemarin). */
async function streakRanking(filter: Record<string, unknown> = { ...BOARD_USERS }, limit = TOP): Promise<StudentRow[]> {
  const users = await User.find({ ...filter, streak: { $gt: 0 }, lastActiveDate: { $in: [todayWIB(), todayWIB(1)] } })
    .sort({ streak: -1, xp: -1, _id: 1 }).limit(limit).select(studentFields).lean();
  return users.map((user, index) => studentRow(user, index + 1));
}

async function globalStreakRank(streak: number) {
  if (streak <= 0) return undefined;
  return (await User.countDocuments({ ...BOARD_USERS, streak: { $gt: streak }, lastActiveDate: { $in: [todayWIB(), todayWIB(1)] } })) + 1;
}

function StudentBoard({ rows, self, metric, campus, page, href }: { rows: StudentRow[]; self: Omit<StudentRow, "rank"> & { rank?: number }; metric: Metric; campus?: Campus; page: number; href: (page: number) => string }) {
  const streakMode = metric === "streak";
  const weekly = metric === "minggu";
  const valueOf = (r: Omit<StudentRow, "rank">) => (streakMode ? r.streak : r.xp);
  const unit = streakMode ? "hari" : "XP";
  const total = pageCount(rows.length);
  const current = Math.min(page, total);
  const podium = current === 1;
  const entry = (r: StudentRow): Entry => ({
    key: r.id,
    rank: r.rank,
    name: r.name,
    sub: `Level ${r.level}`,
    value: valueOf(r),
    unit,
    mine: r.id === self.id,
    visual: (className) => <Avatar id={r.id} name={r.name} v={r.avatarAt} className={cn(avatarTone(r.id), className)} />,
  });
  // Tiga besar sudah tersorot di podium, jadi kartu "Peringkatmu" hanya menumpuk.
  const onPodium = podium && self.rank !== undefined && self.rank <= 3;
  // Papan kosong + belum berperingkat: Empty state di bawah sudah menyapa, kartu hanya jadi dobel.
  const showMyRank = !onPodium && (self.rank !== undefined || rows.length > 0);

  return (
    <>
      {showMyRank && (
        <MyRankCard
          label={campus ? "Peringkatmu di " + campusShortName(campus) : "Peringkatmu"}
          rank={self.rank}
          value={valueOf(self)}
          unit={unit}
          list={rows.map((r) => ({ name: r.name, value: valueOf(r) }))}
          emptyHint={weekly ? "Kumpulkan XP minggu ini untuk masuk papan peringkat." : undefined}
        />
      )}
      {rows.length === 0 ? (
        <Empty>{streakMode ? "Belum ada streak yang menyala. Belajar hari ini dan jadilah yang pertama!" : campus ? "Belum ada teman sekampus yang mengumpulkan XP pada periode ini." : "Belum ada yang mengumpulkan XP pada periode ini. Jadilah yang pertama!"}</Empty>
      ) : (
        <>
          <Board entries={pageSlice(rows, current).map(entry)} podium={podium} />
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
  const podium = current === 1 && !query;
  const own = ranking.find((row) => row.code === ownCampus?.code);
  const entry = (c: CampusRow): Entry => ({
    key: c.code,
    rank: c.rank,
    name: c.name,
    sub: `${c.province} · ${formatNumber(c.members)} kontributor`,
    podiumName: campusShortName(c),
    podiumSub: `${formatNumber(c.members)} kontributor`,
    value: c.xp,
    unit: "XP",
    mine: c.code === ownCampus?.code,
    visual: (className) => (
      <span className={cn("grid shrink-0 rounded-full", className)}>
        <CampusLogo name={c.name} domain={c.domain} className="size-full! rounded-full!" />
      </span>
    ),
  });

  return (
    <>
      {!ownCampus ? (
        <p className="mb-5 rounded-2xl border-2 border-dashed border-line px-4 py-3 text-sm text-muted">
          <Link href="/profil" className="font-semibold text-primary hover:underline">Pilih kampus di profil</Link> agar XP-mu ikut membawa nama kampusmu.
        </p>
      ) : !(podium && own && own.rank <= 3) && (
        <MyRankCard
          label="Kampusmu"
          rank={own?.rank}
          value={own?.xp ?? 0}
          unit="XP"
          list={ranking.map((c) => ({ name: campusShortName(c), value: c.xp }))}
          emptyHint={metric === "minggu" ? "Kumpulkan XP minggu ini untuk masuk papan peringkat." : undefined}
        />
      )}
      <form action="/leaderboard" method="get" role="search" className="mb-4 flex gap-2">
        <input type="hidden" name="tab" value="kampus" />
        {metric === "semua" && <input type="hidden" name="p" value="semua" />}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <LineInput name="q" defaultValue={query} placeholder="Cari kampus atau singkatannya" aria-label="Cari kampus atau singkatan" maxLength={80} enterKeyHint="search" submitOnEnter className="h-12 leading-12 w-full rounded-2xl border-2 border-line bg-card pl-11 pr-3 text-[16px] sm:text-sm outline-none transition focus:border-primary" />
        </div>
        <button type="submit" className="btn-3d shrink-0 rounded-2xl bg-primary px-5 text-sm font-semibold text-on-primary">Cari</button>
      </form>
      {shown.length === 0 ? (
        <Empty>{query ? "Belum ada kampus yang cocok dan mengumpulkan XP pada periode ini." : "Belum ada kampus yang mengumpulkan XP. Jadilah yang pertama!"}</Empty>
      ) : (
        <>
          <Board entries={pageSlice(shown, current).map(entry)} podium={podium} />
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
      <PageBand tone="yellow" pose="podium" title="Leaderboard" description={description} />
      {me.boardOptOut && (
        <p className="mb-4 rounded-2xl border-2 border-line bg-card px-4 py-3 text-sm text-muted">
          Kamu sedang disembunyikan dari Leaderboard, jadi pengguna lain tidak melihatmu di sini.{" "}
          <Link href="/profil" className="font-semibold text-primary hover:underline">Ubah di Profil</Link>
        </p>
      )}
      <Controls tab={tab} metric={metric} query={query} campus={ownCampus} />
      {board}
    </div>
  );
}
