import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId, type Types } from "mongoose";
import { Activity as ActivityIcon, ArrowLeft, Ban, Mail } from "lucide-react";
import { isAdmin, requireAdmin } from "@/lib/admin";
import { bestStreak, levelFromXp, liveStreak } from "@/lib/xp";
import { MASTERED_DAYS, STUDY_CARDS } from "@/lib/flashcards";
import { resolveCampus } from "@/lib/campuses";
import { DAILY, FIELDS, GOALS, LEVELS, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { ACTION_LABEL, banActive, banUntilLabel } from "@/lib/moderation";
import { activeDays, ago, eventLabel, lastDays, shortDate } from "@/lib/admin-stats";
import { cn, formatDate, formatNumber, timeAgo } from "@/lib/utils";
import { dayWIB, todayWIB } from "@/lib/date";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { Flashcard } from "@/models/Flashcard";
import { Activity } from "@/models/Activity";
import { Event } from "@/models/Event";
import { ChatThread } from "@/models/ChatThread";
import { Report } from "@/models/Report";
import { AdminLog } from "@/models/AdminLog";
import { Visit } from "@/models/Visit";
import { SEGMENTS, lifecycle } from "@/lib/admin-segments";
import { BOUNCE_SEC, DEVICE_LABEL, duration, sectionLabel } from "@/lib/usage";
import { InternalToggle } from "../../InternalToggle";
import { TrendChart } from "../../charts";
import { Empty, HBars, Kpi, KpiRow, Pill, Section, Segmented, Table, box } from "../../ui";
import { NoteEditor, UserActions } from "./UserActions";

export const metadata = { title: "Admin · Detail pengguna", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TABS = { ringkasan: "Ringkasan", aktivitas: "Aktivitas", materi: "Materi & Laporan", admin: "Catatan Admin" } as const;
type Tab = keyof typeof TABS;

const lbl = (list: readonly { key: string; label: string }[], k?: string | null) => list.find((x) => x.key === k)?.label ?? "–";
const STATUS: Record<string, { tone: "success" | "danger" | "sun"; label: string }> = {
  ready: { tone: "success", label: "Siap" },
  error: { tone: "danger", label: "Gagal" },
  processing: { tone: "sun", label: "Diproses" },
};
const CATEGORY: Record<string, string> = { "salah-fakta": "Salah fakta", membingungkan: "Membingungkan", "kurang-lengkap": "Kurang lengkap", lainnya: "Lainnya" };
const clock = (d: Date) => new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const loadUser = (id: string) => User.findById(id).select("-passwordHash -avatar -avatarType").lean();
type UserDoc = NonNullable<Awaited<ReturnType<typeof loadUser>>>;

const dayTitle = (day: string) => {
  if (day === todayWIB()) return "Hari ini";
  if (day === todayWIB(1)) return "Kemarin";
  return new Date(day + "T00:00:00Z").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
};

/** Detail satu pengguna: identitas & status, tindakan admin, lalu sub-halaman Ringkasan / Aktivitas / Materi / Catatan Admin. */
export default async function AdminUserPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ bagian?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const bagian = (await searchParams).bagian;
  const tab: Tab = bagian && bagian in TABS ? (bagian as Tab) : "ringkasan";
  const user = await loadUser(id);
  if (!user) notFound();
  const uid = user._id;
  const days = await activeDays({ userIds: [uid] });

  const campus = resolveCampus(user.universityCode, user.university);
  const lvl = levelFromXp(user.xp);
  const active = [...(days.byUser.get(String(uid)) ?? [])].sort();
  const last = active.at(-1);
  const banned = banActive(user);
  const adminAccount = isAdmin(user.email);
  const base = `/admin/pengguna/${id}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/admin/pengguna" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Semua pengguna
      </Link>

      <div className={cn(box, "flex flex-col gap-4 lg:flex-row lg:items-center")}>
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Avatar id={String(uid)} name={user.name} v={user.avatarAt} className={cn("size-16 shrink-0 text-2xl", avatarTone(String(uid)))} />
          <div className="min-w-0">
            <h1 className="truncate text-[22px] font-bold leading-tight sm:text-2xl">{user.name}</h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <Mail className="size-4 shrink-0" /> <span className="truncate">{user.email}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {banned && <Pill tone="danger">Diblokir</Pill>}
              {user.hideFromBoard && <Pill tone="sun">Disembunyikan dari peringkat</Pill>}
              {adminAccount && <Pill tone="info">Admin</Pill>}
              {!adminAccount && user.internal && <Pill tone="info">Akun uji (tidak dihitung di analisa)</Pill>}
              <Pill tone="muted">Level {lvl.level} · {lvl.title}</Pill>
              {(campus || user.university) && <Pill tone="muted">{campus?.name ?? user.university}</Pill>}
              {!user.onboarded && <Pill tone="danger">Belum onboarding</Pill>}
            </div>
            <p className="mt-2 text-xs text-muted">
              Bergabung {formatDate(user.createdAt)} · terakhir aktif {ago(last)}
            </p>
          </div>
        </div>
        {!adminAccount && (
          <div className="flex flex-col gap-2 lg:items-end">
            <UserActions id={String(uid)} name={user.name} banned={banned} hidden={!!user.hideFromBoard} />
            <InternalToggle id={String(uid)} internal={!!user.internal} />
          </div>
        )}
      </div>

      {banned && (
        <div className="flex gap-3 rounded-3xl border-2 border-danger/30 bg-danger-soft px-4 py-3.5 text-sm sm:px-5">
          <Ban className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={1.8} />
          <p className="leading-relaxed">
            <b>Diblokir {banUntilLabel(user)}</b>
            {user.bannedAt && <span className="text-muted"> · sejak {formatDate(user.bannedAt)}</span>}
            {user.banReason && <span className="block [overflow-wrap:anywhere]">Alasan: {user.banReason}</span>}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented label="Bagian" current={tab} items={(Object.keys(TABS) as Tab[]).map((k) => ({ key: k, label: TABS[k], href: k === "ringkasan" ? base : `${base}?bagian=${k}` }))} />
        <Link href={`/admin/aktivitas?pengguna=${id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ActivityIcon className="size-4" /> Umpan aktivitasnya
        </Link>
      </div>

      {tab === "ringkasan" && <Overview user={user} active={active} />}
      {tab === "aktivitas" && <Timeline uid={uid} />}
      {tab === "materi" && <Materials uid={uid} />}
      {tab === "admin" && <AdminNotes uid={uid} note={user.adminNote ?? ""} />}
    </div>
  );
}


async function Overview({ user, active }: { user: UserDoc; active: string[] }) {
  const uid = user._id;
  const [materials, quizAgg, cards, mastered, xp30, events, chat, visits, engagement] = await Promise.all([
    Material.aggregate<{ n: number; read: number; explained: number }>([
      { $match: { userId: uid } },
      {
        $group: {
          _id: null,
          n: { $sum: 1 },
          read: { $sum: { $size: { $ifNull: ["$readChapters", []] } } },
          explained: { $sum: { $size: { $ifNull: ["$explainedChapters", []] } } },
        },
      },
    ]),
    QuizAttempt.aggregate<{ n: number; avg: number | null }>([
      { $match: { userId: uid } },
      { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: { $cond: [{ $gt: ["$total", 0] }, { $divide: ["$score", "$total"] }, null] } } } },
    ]),
    Flashcard.countDocuments({ userId: uid, ...STUDY_CARDS }),
    Flashcard.countDocuments({ userId: uid, ...STUDY_CARDS, interval: { $gte: MASTERED_DAYS } }),
    Activity.find({ userId: uid, date: { $gte: todayWIB(29) } }).select("date xp").lean(),
    Event.aggregate<{ _id: string; total: number; last: string }>([
      { $match: { userId: uid, name: { $ne: "kunjungan" } } },
      { $group: { _id: "$name", total: { $sum: "$count" }, last: { $max: "$day" } } },
    ]),
    ChatThread.aggregate<{ threads: number; messages: number }>([
      { $match: { userId: uid, kind: "tutor" } },
      { $group: { _id: null, threads: { $sum: 1 }, messages: { $sum: { $size: { $ifNull: ["$messages", []] } } } } },
    ]),
    Visit.find({ userId: uid, day: { $gte: todayWIB(29) } }).select("activeSec device").lean(),
    lifecycle(),
  ]);
  const lvl = levelFromXp(user.xp);
  const seg = engagement.get(String(uid))?.segment;
  const activeSec = visits.reduce((s, v) => s + v.activeSec, 0);
  const deviceCount = new Map<string, number>();
  for (const v of visits) deviceCount.set(v.device ?? "desktop", (deviceCount.get(v.device ?? "desktop") ?? 0) + 1);
  const mainDevice = [...deviceCount].sort((a, b) => b[1] - a[1])[0]?.[0];
  const quiz = quizAgg[0];
  const mat = materials[0];
  const chats = chat[0];
  const xpDays = new Map(xp30.map((a) => [a.date, a.xp]));
  const p = user.preferences;
  const usage = events.map((e) => ({ label: eventLabel(e._id), value: e.total, key: e._id, note: `terakhir ${ago(e.last)}` })).sort((a, b) => b.value - a.value);
  const prefs = [
    ["Jenjang", lbl(LEVELS, p?.level)],
    ["Bidang", lbl(FIELDS, p?.field)],
    ["Tujuan", (p?.goals ?? []).map((g) => lbl(GOALS, g)).join(", ") || "–"],
    ["Target harian", DAILY.find((d) => d.minutes === p?.dailyMinutes)?.desc ?? "–"],
    ["Waktu belajar", lbl(STUDY_TIMES, p?.studyTime)],
    ["Cara AI menjelaskan", (p?.styles ?? []).map((s) => lbl(STYLES, s)).join(", ") || "–"],
    ["Gaya bahasa AI", lbl(TONES, p?.tone)],
  ];

  return (
    <div className="space-y-5">
      <KpiRow>
        <Kpi label="Total XP" value={user.xp} sub={`${formatNumber(lvl.needed - lvl.current)} XP lagi ke Level ${lvl.level + 1}`} />
        <Kpi label="Streak" value={`${liveStreak(user)} hari`} sub={`rekor ${bestStreak(active)} hari`} />
        <Kpi label="Hari aktif" value={active.length} sub={active[0] ? `sejak ${shortDate(active[0])}` : "belum ada"} />
        <Kpi label="Materi" value={mat?.n ?? 0} sub={`${formatNumber(mat?.read ?? 0)} bab selesai dibaca`} />
        <Kpi label="Kuis dikerjakan" value={quiz?.n ?? 0} sub={quiz?.avg != null ? `rata-rata nilai ${Math.round(quiz.avg * 100)}` : "belum ada"} />
        <Kpi label="Kartu dikuasai" value={mastered} sub={`dari ${formatNumber(cards)} flashcard`} />
        <Kpi label="Pesan Chat AI" value={chats?.messages ?? 0} sub={`${formatNumber(chats?.threads ?? 0)} percakapan`} />
        <Kpi label="Bab dijelaskan" value={mat?.explained ?? 0} sub="dengan kata-katanya sendiri (nilai ≥ 60)" />
      </KpiRow>

      <KpiRow>
        <Kpi label="Segmen" value={<span className="text-lg">{seg ? SEGMENTS[seg].label : "–"}</span>} sub={seg ? SEGMENTS[seg].desc : "akun admin/uji atau belum onboarding"} />
        <Kpi label="Waktu aktif 30 hari" value={duration(activeSec)} sub={`${formatNumber(visits.length)} sesi`} />
        <Kpi label="Rata-rata per sesi" value={visits.length ? duration(activeSec / visits.length) : "–"} sub={mainDevice ? `paling sering di ${DEVICE_LABEL[mainDevice] ?? mainDevice}` : undefined} />
        <Kpi label="Langsung keluar" value={visits.length ? `${Math.round((visits.filter((v) => v.activeSec < BOUNCE_SEC).length / visits.length) * 100)}%` : "–"} sub={`sesi < ${BOUNCE_SEC} detik`} goodUp={false} />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="xp-harian" title="XP per hari" desc="30 hari terakhir.">
          <TrendChart data={lastDays(30).map((d) => ({ label: shortDate(d), value: xpDays.get(d) ?? 0 }))} unit="XP" />
        </Section>
        <Section id="fitur-user" title="Fitur yang dipakai" desc="Jumlah sejak pencatatan dimulai.">
          <HBars rows={usage.slice(0, 10)} empty="Belum ada aktivitas tercatat." />
        </Section>
      </div>

      <Section id="pref-user" title="Jawaban onboarding" desc="Dipakai AI untuk mempersonalisasi catatan, kuis, dan chat.">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {prefs.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}

/** Jejak aktivitas per hari (30 hari): apa saja yang dilakukan, berapa kali, jam terakhirnya, dan XP hari itu. */
async function Timeline({ uid }: { uid: Types.ObjectId }) {
  const since = todayWIB(29);
  const [events, xp, quizzes, sessions] = await Promise.all([
    Event.find({ userId: uid, day: { $gte: since } }).sort({ day: -1, lastAt: -1 }).lean(),
    Activity.find({ userId: uid, date: { $gte: since } }).select("date xp").lean(),
    QuizAttempt.find({ userId: uid }).sort({ createdAt: -1 }).limit(10).select("score total createdAt").lean(),
    Visit.find({ userId: uid, day: { $gte: since } }).sort({ startAt: -1 }).lean(),
  ]);
  const xpDays = new Map(xp.map((a) => [a.date, a.xp]));
  const secDays = new Map<string, number>();
  for (const v of sessions) secDays.set(v.day, (secDays.get(v.day) ?? 0) + v.activeSec);
  const byDay = new Map<string, typeof events>();
  for (const e of events) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  for (const d of [...xpDays.keys(), ...secDays.keys()]) if (!byDay.has(d)) byDay.set(d, []);
  const daysList = [...byDay.keys()].sort().reverse();

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Section id="jejak" className="lg:col-span-2" title="Jejak 30 hari terakhir" desc={`${daysList.length} hari aktif. Jam = terakhir kali aktivitas itu terjadi hari itu.`}>
        {daysList.length === 0 ? (
          <Empty>Tidak ada aktivitas dalam 30 hari terakhir.</Empty>
        ) : (
          <ol className="space-y-5">
            {daysList.map((d) => {
              const list = byDay.get(d)!.filter((e) => e.name !== "kunjungan");
              const visited = byDay.get(d)!.some((e) => e.name === "kunjungan");
              return (
                <li key={d}>
                  <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                    <h3 className="text-sm font-semibold">{dayTitle(d)}</h3>
                    <span className="text-xs text-muted">
                      {[secDays.get(d) ? `${duration(secDays.get(d)!)} aktif` : "", xpDays.get(d) ? `+${formatNumber(xpDays.get(d)!)} XP` : ""].filter(Boolean).join(" · ") ||
                        (visited ? "hanya membuka aplikasi" : "")}
                    </span>
                  </div>
                  {list.length > 0 && (
                    <ul className="space-y-1.5">
                      {list.map((e) => (
                        <li key={String(e._id)} className="flex items-center gap-3 text-sm">
                          <span className="w-11 shrink-0 text-xs tabular-nums text-muted">{e.lastAt ? clock(e.lastAt) : "–"}</span>
                          <span className="min-w-0 flex-1 truncate">{eventLabel(e.name)}</span>
                          {(e.count ?? 0) > 1 && <span className="shrink-0 text-xs tabular-nums text-muted">{formatNumber(e.count ?? 0)}×</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </Section>
      <div className="space-y-5">
        <Section id="sesi-user" title="Sesi terakhir" desc="Waktu aktif, halaman dibuka, masuk → keluar.">
          {sessions.length === 0 ? (
            <Empty>Belum ada sesi tercatat.</Empty>
          ) : (
            <ul className="-my-1 divide-y divide-line">
              {sessions.slice(0, 12).map((v) => (
                <li key={String(v._id)} className="py-2.5 text-sm">
                  <p className="flex items-baseline justify-between gap-3">
                    <b className={cn("tabular-nums", v.activeSec < BOUNCE_SEC && "text-danger")}>{duration(v.activeSec)}</b>
                    <span className="text-xs text-muted">
                      {dayTitle(v.day)}, {clock(v.startAt)} · {DEVICE_LABEL[v.device ?? "desktop"] ?? v.device}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] text-muted">
                    {formatNumber(v.views ?? 0)} halaman · {sectionLabel(v.entry ?? "")} → {sectionLabel(v.exit ?? "")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section id="kuis-user" title="Kuis terakhir" desc="Nilai tiap percobaan.">
          {quizzes.length === 0 ? (
            <Empty>Belum mengerjakan kuis.</Empty>
          ) : (
            <HBars rows={quizzes.map((q, i) => ({ label: ago(dayWIB(q.createdAt)), value: q.total ? Math.round(((q.score ?? 0) / q.total) * 100) : 0, key: String(i), note: `${q.score}/${q.total}` }))} />
          )}
        </Section>
      </div>
    </div>
  );
}

async function Materials({ uid }: { uid: Types.ObjectId }) {
  const [materials, reports] = await Promise.all([
    Material.aggregate<{ _id: unknown; title: string; subject?: string; status?: string; error?: string; createdAt: Date; read: number; chapters: number }>([
      { $match: { userId: uid } },
      { $sort: { createdAt: -1 } },
      { $limit: 50 },
      {
        $project: {
          title: 1, subject: 1, status: 1, error: 1, createdAt: 1,
          read: { $size: { $ifNull: ["$readChapters", []] } },
          chapters: { $size: { $regexFindAll: { input: { $ifNull: ["$summary", ""] }, regex: /^## /m } } },
        },
      },
    ]),
    Report.find({ userId: uid }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  return (
    <div className="space-y-5">
      <Section id="materi-user" title="Materi" desc={materials.length >= 50 ? "50 terbaru." : `${materials.length} materi.`}>
        {materials.length === 0 ? (
          <Empty>Belum mengunggah materi.</Empty>
        ) : (
          <Table head={["Judul", "Mata kuliah", "Status", "Bab dibaca", "Dibuat"]} minWidth={600}>
            {materials.map((m) => (
              <tr key={String(m._id)}>
                <td className="max-w-[260px]">
                  <span className="block truncate font-semibold" title={m.title}>{m.title}</span>
                  {m.status === "error" && m.error && <span className="block truncate text-xs text-danger" title={m.error}>{m.error}</span>}
                </td>
                <td className="max-w-[140px] truncate text-muted">{m.subject || "–"}</td>
                <td>
                  <Pill tone={STATUS[m.status ?? "processing"]?.tone ?? "sun"}>{STATUS[m.status ?? "processing"]?.label ?? m.status}</Pill>
                </td>
                <td className="tabular-nums text-muted">
                  {m.read} / {m.chapters}
                </td>
                <td className="whitespace-nowrap text-muted">{ago(dayWIB(m.createdAt))}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      <Section id="lapor-user" title="Laporan yang dikirim">
        {reports.length === 0 ? (
          <Empty>Belum pernah melapor.</Empty>
        ) : (
          <ul className="space-y-2">
            {reports.map((r) => (
              <li key={String(r._id)} className="rounded-2xl bg-raised/60 p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Pill tone={r.resolvedAt ? "success" : "danger"}>{r.resolvedAt ? "Selesai" : "Baru"}</Pill>
                  {CATEGORY[r.category ?? ""] ?? r.category} · {ago(dayWIB(r.createdAt))}
                </p>
                {r.message && <p className="mt-1 [overflow-wrap:anywhere]">{r.message}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

async function AdminNotes({ uid, note }: { uid: Types.ObjectId; note: string }) {
  const logs = await AdminLog.find({ targetId: uid }).sort({ createdAt: -1 }).limit(30).lean();
  const admins = new Map((await User.find({ _id: { $in: logs.map((l) => l.adminId) } }).select("name").lean()).map((u) => [String(u._id), u.name]));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section id="catatan" title="Catatan admin" desc="Hanya terlihat oleh admin. Mis. riwayat peringatan, kasus curang, permintaan pengguna.">
        <NoteEditor id={String(uid)} initial={note} />
      </Section>
      <Section id="riwayat" title="Riwayat tindakan admin" desc="Blokir, paksa keluar, dan perubahan lain pada akun ini.">
        {logs.length === 0 ? (
          <Empty>Belum ada tindakan admin.</Empty>
        ) : (
          <ul className="-my-1 divide-y divide-line">
            {logs.map((l) => (
              <li key={String(l._id)} className="py-2.5 text-sm">
                <p>
                  <b>{admins.get(String(l.adminId)) ?? "Admin"}</b> {(ACTION_LABEL[l.action] ?? l.action).toLowerCase()}
                </p>
                {l.detail && <p className="mt-0.5 text-[13px] text-muted [overflow-wrap:anywhere]">{l.detail}</p>}
                <p className="mt-0.5 text-xs text-muted">{timeAgo(l.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
