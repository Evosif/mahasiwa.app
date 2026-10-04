import Link from "next/link";
import { BookOpen, CalendarCheck, Flame, GraduationCap, Layers, Lightbulb, Mail, Pencil, Target, Trophy, Zap, type LucideIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bestStreak, levelFromXp, liveStreak, xpRank } from "@/lib/xp";
import { MASTERED_DAYS, STUDY_CARDS } from "@/lib/flashcards";
import { resolveCampus } from "@/lib/campuses";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { formatDate, formatNumber } from "@/lib/utils";
import { todayWIB } from "@/lib/date";
import { CountUp, IconChip, PageHeader } from "@/components/ui";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { Flashcard } from "@/models/Flashcard";
import { Activity } from "@/models/Activity";
import { AccountActions, AvatarPicker, BoardVisibility, DeleteAccount, PasswordChange, ProfileForm } from "./ProfileClient";
import { DisplaySettings } from "./DisplaySettings";

export const metadata = { title: "Profil" };

const lbl = <T extends { key: string; label: string }>(list: readonly T[], k?: string | null) => list.find((x) => x.key === k)?.label ?? "–";

const panel = "rounded-3xl border-2 border-line bg-card";

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{desc}</p>
      </div>
      <div className="shrink-0 sm:w-64">{children}</div>
    </div>
  );
}

type StatProps = { icon: LucideIcon; tone: "primary" | "sun" | "info" | "success" | "accent"; label: string; value: number | string; unit?: string; sub: string; href?: string };

/** Satu ubin statistik; yang punya halaman sendiri (streak, peringkat) bisa diklik. */
function Stat({ icon: Icon, tone, label, value, unit, sub, href }: StatProps) {
  const body = (
    <>
      <span className="flex items-center gap-2">
        <IconChip tone={tone} className="size-8!">
          <Icon className="size-4" />
        </IconChip>
        <span className="truncate text-sm text-muted">{label}</span>
      </span>
      <span className="mt-3 flex items-baseline gap-1">
        <span className="font-display text-2xl font-bold leading-none tabular-nums">{typeof value === "number" ? <CountUp value={value} /> : value}</span>
        {unit && <span className="text-sm font-semibold text-muted">{unit}</span>}
      </span>
      <span className="mt-1.5 block truncate text-xs text-muted">{sub}</span>
    </>
  );
  const cls = "lift-quiet group block rounded-3xl border-2 border-line bg-card p-4";
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export default async function ProfilPage() {
  const user = await requireUser();
  const [materials, quizAgg, cards, mastered, acts, board] = await Promise.all([
    Material.find({ userId: user._id }).select("readChapters explainedChapters").lean(),
    QuizAttempt.aggregate<{ n: number; avg: number | null }>([
      { $match: { userId: user._id } },
      { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: { $cond: [{ $gt: ["$total", 0] }, { $divide: ["$score", "$total"] }, null] } } } },
    ]),
    Flashcard.countDocuments({ userId: user._id, ...STUDY_CARDS }),
    Flashcard.countDocuments({ userId: user._id, ...STUDY_CARDS, interval: { $gte: MASTERED_DAYS } }),
    Activity.find({ userId: user._id, xp: { $gt: 0 } }).select("date xp").lean(),
    xpRank(user.xp),
  ]);
  const lvl = levelFromXp(user.xp);
  const p = user.preferences;
  const campus = resolveCampus(user.universityCode, user.university);

  const today = todayWIB();
  const activeDays = new Set(acts.map((a) => a.date));
  if (user.lastActiveDate === today && user.dailyXp > 0) activeDays.add(today);
  const streak = liveStreak(user);
  const weekStart = todayWIB(6);
  const weekXp = acts.reduce((sum, a) => sum + (a.date >= weekStart ? a.xp : 0), 0);
  const chaptersRead = materials.reduce((sum, m) => sum + (m.readChapters?.length ?? 0), 0);
  const explained = materials.reduce((sum, m) => sum + (m.explainedChapters?.length ?? 0), 0);
  const quiz = quizAgg[0];

  const stats: StatProps[] = [
    { icon: Flame, tone: "primary", label: "Streak", value: streak, unit: "hari", sub: `Rekor ${formatNumber(Math.max(bestStreak(activeDays), streak))} hari`, href: "/streak" },
    { icon: Zap, tone: "sun", label: "Total XP", value: user.xp, sub: `+${formatNumber(weekXp)} XP 7 hari terakhir` },
    { icon: Trophy, tone: "info", label: "Peringkat", value: board.rank ? "#" + formatNumber(board.rank) : "—", sub: board.rank ? `dari ${formatNumber(Math.max(board.total, board.rank))} mahasiswa` : "Kumpulkan XP dulu", href: "/leaderboard?p=semua" },
    { icon: CalendarCheck, tone: "success", label: "Hari aktif", value: activeDays.size, unit: "hari", sub: `Sejak ${formatDate(user.createdAt)}` },
    { icon: BookOpen, tone: "primary", label: "Materi", value: materials.length, sub: `${formatNumber(chaptersRead)} bab selesai dibaca` },
    { icon: Target, tone: "info", label: "Kuis dikerjakan", value: quiz?.n ?? 0, sub: quiz?.avg != null ? `Rata-rata nilai ${Math.round(quiz.avg * 100)}` : "Belum ada kuis" },
    { icon: Layers, tone: "success", label: "Kartu dikuasai", value: mastered, sub: `dari ${formatNumber(cards)} flashcard` },
    {
      icon: Lightbulb,
      tone: "accent",
      label: "Bab dijelaskan",
      value: explained,
      sub: explained ? "dengan kata-katamu sendiri" : "Coba di akhir tiap bab",
    },
  ];

  const prefs = [
    { k: "Jenjang", v: lbl(LEVELS, p?.level) },
    ...(p?.level && HAS_SEMESTER.includes(p.level) ? [{ k: "Semester", v: lbl(SEMESTERS, p?.semester) }] : []),
    { k: "Bidang", v: lbl(FIELDS, p?.field) },
    { k: "Program studi", v: p?.program || "–" },
    { k: "Target harian", v: DAILY.find((d) => d.minutes === p?.dailyMinutes)?.desc ?? "–" },
    { k: "Waktu belajar", v: lbl(STUDY_TIMES, p?.studyTime) },
    { k: "Tujuan", v: (p?.goals ?? []).map((g) => lbl(GOALS, g)).join(", ") || "–" },
    { k: "Cara AI menjelaskan", v: (p?.styles ?? []).map((s) => lbl(STYLES, s)).join(", ") || "–" },
    { k: "Bentuk ujian", v: (p?.examTypes ?? []).map((x) => lbl(EXAM_TYPES, x)).join(", ") || "–" },
    { k: "Yang menghambat belajar", v: (p?.struggles ?? []).map((x) => lbl(STRUGGLES, x)).join(", ") || "–" },
    { k: "Minat (untuk contoh)", v: (p?.interests ?? []).map((x) => lbl(INTERESTS, x)).join(", ") || "–" },
    { k: "Gaya bahasa AI", v: lbl(TONES, p?.tone) },
  ];

  return (
    <div className="stagger mx-auto max-w-[880px]">
      <PageHeader title="Profil" description="Kelola informasi dan preferensi akun kamu" />

      {/* Identitas + progres level */}
      <div className={`${panel} flex items-center gap-4 p-5 sm:gap-6 sm:p-7`}>
        <AvatarPicker id={String(user._id)} name={user.name} v={user.avatarAt ?? 0} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold sm:text-2xl">{user.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted">
            <Mail className="size-4 shrink-0" />
            <span className="truncate">{user.email}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <Link href="/level" className="rounded-full bg-sun-soft px-2.5 py-1 text-sun transition hover:brightness-95">
              Level {lvl.level} · {lvl.title}
            </Link>
            {user.university && (
              <span className="flex min-w-0 max-w-full items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-muted" title={user.university}>
                <GraduationCap className="size-3.5 shrink-0" /> <span className="truncate">{user.university}</span>
              </span>
            )}
          </div>
          <div className="mt-4 max-w-md">
            <div className="flex justify-between gap-3 text-xs text-muted">
              <span className="tabular-nums">{formatNumber(lvl.current)} / {formatNumber(lvl.needed)} XP</span>
              <Link href="/level" className="hover:text-primary">{formatNumber(lvl.needed - lvl.current)} XP lagi ke Level {lvl.level + 1}</Link>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised">
              <div className="level-progress bar-grow h-full rounded-full" style={{ width: `${Math.max(lvl.progress * 100, 2)}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Statistik belajar */}
      <section className="mt-6" aria-labelledby="stat-title">
        <h2 id="stat-title" className="mb-3 text-lg font-bold">Statistik Belajar</h2>
        <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => <Stat key={s.label} {...s} />)}
        </div>
      </section>

      {/* Pengaturan profil */}
      <section className={`${panel} mt-5 p-5 sm:p-7`}>
        <h2 className="text-xl font-bold">Pengaturan Profil</h2>
        <ProfileForm name={user.name} university={user.university ?? ""} universityCode={user.universityCode ?? ""} campus={campus} />
      </section>

      {/* Pengaturan tampilan (per perangkat) */}
      <section className={`${panel} mt-5 p-5 sm:p-7`}>
        <h2 className="text-xl font-bold">Pengaturan Tampilan</h2>
        <p className="text-sm text-muted">Atur supaya nyaman dibaca lama. Disimpan di perangkat ini, jadi HP dan laptop bisa berbeda.</p>
        <DisplaySettings />
      </section>

      {/* Preferensi AI */}
      <section className={`${panel} mt-5 p-5 sm:p-7`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Preferensi Belajar</h2>
            <p className="text-sm text-muted">Dipakai AI untuk menyesuaikan penjelasan dan target harian</p>
          </div>
          <Link href="/onboarding?edit=1" className="flex shrink-0 items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold hover:border-primary hover:text-primary">
            <Pencil className="size-4" /> Ubah
          </Link>
        </div>
        <dl className="mt-3 divide-y divide-line">
          {prefs.map((x) => (
            <div key={x.k} className="flex flex-col gap-0.5 py-3 text-sm sm:flex-row sm:justify-between sm:gap-6">
              <dt className="text-muted">{x.k}</dt>
              <dd className="font-medium sm:text-right">{x.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Akun */}
      <section className={`${panel} mt-5 p-5 sm:p-7`}>
        <h2 className="text-xl font-bold">Akun</h2>
        <div className="divide-y divide-line">
          <Row title="Bergabung sejak" desc="Tanggal akun kamu dibuat">
            <p className="font-medium sm:text-right">{formatDate(user.createdAt)}</p>
          </Row>
          <Row title="Kata sandi" desc={user.passwordHash ? "Ganti kata sandi yang dipakai untuk masuk" : "Akunmu masuk lewat Google"}>
            {user.passwordHash ? (
              <PasswordChange email={user.email} />
            ) : (
              <p className="text-sm leading-relaxed text-muted sm:text-right">
                Belum ada kata sandi. Untuk bisa masuk dengan email juga, keluar lalu pakai “Lupa kata sandi?” di halaman Masuk.
              </p>
            )}
          </Row>
          <Row title="Tampil di Leaderboard" desc="Nama, foto, kampus, XP, dan streak-mu terlihat pengguna lain di peringkat">
            <BoardVisibility initial={!user.boardOptOut} />
          </Row>
          <Row title="Keluar" desc="Keluar dari akun di perangkat ini">
            <AccountActions />
          </Row>
          <Row title="Hapus akun" desc="Hapus akun beserta semua materi & riwayat belajarmu secara permanen">
            <DeleteAccount email={user.email} hasPassword={!!user.passwordHash} />
          </Row>
        </div>
      </section>
    </div>
  );
}
