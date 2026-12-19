import Link from "next/link";
import { GraduationCap, Pencil } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bestStreak, levelFromXp, liveStreak, xpRank } from "@/lib/xp";
import { MASTERED_DAYS, STUDY_CARDS } from "@/lib/flashcards";
import { resolveCampus } from "@/lib/campuses";
import { EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { cn, formatNumber } from "@/lib/utils";
import { todayWIB } from "@/lib/date";
import { CountUp } from "@/components/ui";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { Flashcard } from "@/models/Flashcard";
import { Activity } from "@/models/Activity";
import { Course } from "@/models/Course";
import { AccountActions, AvatarPicker, BoardVisibility, DeleteAccount, PasswordChange, PhotoRow, ProfileForm } from "./ProfileClient";
import { DisplaySettings } from "./DisplaySettings";

export const metadata = { title: "Profil" };

/** Label pilihan onboarding; `null` bila kosong/tidak dikenal (baris preferensi lalu menampilkan "Belum diisi"). */
const lbl = <T extends { key: string; label: string }>(list: readonly T[], k?: string | null) => list.find((x) => x.key === k)?.label ?? null;
const lbls = <T extends { key: string; label: string }>(list: readonly T[], keys?: readonly string[] | null) =>
  (keys ?? []).map((k) => lbl(list, k)).filter((x): x is string => !!x);

const panel = "rounded-3xl border-2 border-line bg-card";
const sectionLabel = "font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-muted";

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

type StatProps = { icon: FlatIconName; label: string; value: number | null; prefix?: string; unit?: string; sub: string; href?: string };

/**
 * Angka ringkasan tanpa kotak (pola "Overview" profil di moodboard): ikon flat + angka besar + label, lalu satu baris
 * keterangan. Yang punya halaman sendiri (streak, peringkat) bisa diklik.
 */
function Stat({ icon, label, value, prefix, unit, sub, href, delay }: StatProps & { delay: number }) {
  const body = (
    <>
      <FlatIcon name={icon} className="size-9 shrink-0 sm:size-11" />
      <span className="min-w-0">
        <span className="tabular block truncate text-[22px] font-bold leading-tight sm:text-2xl">
          {value === null ? (
            "-"
          ) : (
            <>
              {prefix}
              {/* CountUp = animasi CSS tanpa pemisah ribuan; angka ≥ 1.000 ditulis terformat (sama dengan pita) */}
              {value >= 1000 ? formatNumber(value) : <CountUp value={value} delay={delay} />}
            </>
          )}
          {unit && <span className="ml-1 text-[15px] font-semibold">{unit}</span>}
        </span>
        <span className="block truncate text-[13px] font-semibold">{label}</span>
        <span className="block text-[12.5px] leading-snug text-muted">{sub}</span>
      </span>
    </>
  );
  const cls = "flex items-start gap-2.5 rounded-2xl p-2.5 sm:gap-3 sm:p-4";
  return href ? (
    <Link href={href} className={cn(cls, "press transition-colors hover:bg-raised/70")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function StatGroup({
  id,
  title,
  items,
  cols,
  delay,
  children,
}: {
  id: string;
  title: string;
  items: StatProps[];
  cols: string;
  delay: number;
  children?: React.ReactNode;
}) {
  return (
    <section className="fade-up" style={{ animationDelay: `${delay}ms` }} aria-labelledby={id}>
      <h2 id={id} className={cn(sectionLabel, "mb-2")}>
        {title}
      </h2>
      <div className={cn("grid grid-cols-2 gap-1", cols)}>
        {items.map((s, i) => (
          <Stat key={s.label} {...s} delay={delay + i * 40} />
        ))}
      </div>
      {children}
    </section>
  );
}

/** DEBUG ?debug=true: apakah query aktif (searchParams Next 16 berupa Promise). Hapus fungsi + pemakaiannya untuk bersih. */
async function isDebug(searchParams?: Promise<{ debug?: string }>) {
  const sp = searchParams ? await searchParams : {};
  return sp.debug === "true" || sp.debug === "1";
}

export default async function ProfilPage({ searchParams }: { searchParams?: Promise<{ debug?: string }> }) {
  const user = await requireUser();
  const [materials, quizAgg, cards, mastered, acts, board, courses] = await Promise.all([
    Material.find({ userId: user._id }).select("readChapters").lean(),
    QuizAttempt.aggregate<{ n: number; avg: number | null }>([
      { $match: { userId: user._id } },
      { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: { $cond: [{ $gt: ["$total", 0] }, { $divide: ["$score", "$total"] }, null] } } } },
    ]),
    Flashcard.countDocuments({ userId: user._id, ...STUDY_CARDS }),
    Flashcard.countDocuments({ userId: user._id, ...STUDY_CARDS, interval: { $gte: MASTERED_DAYS } }),
    Activity.find({ userId: user._id, xp: { $gt: 0 } }).select("date xp").lean(),
    xpRank(user.xp),
    Course.countDocuments({ userId: user._id }),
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
  const quiz = quizAgg[0];
  const levelPct = Math.round(lvl.progress * 100);
  const joined = new Date(user.createdAt).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  const joinedShort = new Date(user.createdAt).toLocaleDateString("id-ID", { month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  const debug = await isDebug(searchParams);

  const overview: StatProps[] = [
    { icon: "flame", label: "Streak", value: streak, unit: "hari", sub: `Rekor ${formatNumber(Math.max(bestStreak([...activeDays, ...(user.frozenDays ?? [])]), streak))} hari`, href: "/streak" },
    { icon: "bolt", label: "Total XP", value: user.xp, sub: `+${formatNumber(weekXp)} minggu ini` },
    { icon: "trophy", label: "Peringkat", value: board.rank || null, prefix: "#", sub: board.rank ? `dari ${formatNumber(Math.max(board.total, board.rank))} mahasiswa` : "Kumpulkan XP dulu", href: "/leaderboard?p=semua" },
    { icon: "calendar", label: "Hari aktif", value: activeDays.size, unit: "hari", sub: `Sejak ${joinedShort}` },
  ];
  const study: StatProps[] = [
    { icon: "doc", label: "Materi", value: materials.length, sub: `${formatNumber(courses)} mata kuliah` },
    { icon: "text", label: "Bab dibaca", value: chaptersRead, sub: `dari ${formatNumber(materials.length)} materi` },
    { icon: "target", label: "Kuis dikerjakan", value: quiz?.n ?? 0, sub: quiz?.avg != null ? `Rata-rata nilai ${Math.round(quiz.avg * 100)}` : "Belum ada kuis" },
    { icon: "cards", label: "Kartu dikuasai", value: mastered, sub: `dari ${formatNumber(cards)} flashcard` },
  ];

  // Preferensi = apa yang AI tahu tentangmu, dikelompokkan jadi 3 kartu bermakna (bukan tabel 12 baris / chip abu-abu):
  // siapa kamu, apa targetmu, dan bagaimana AI menjelaskan. Nilai jamak tampil per baris.
  const lower = (x: string | null) => (x && /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
  const joinOf = (xs: (string | null | undefined)[], sep = ", ") => xs.filter((x): x is string => !!x).join(sep) || null;
  const field = lbl(FIELDS, p?.field);
  const prefGroups: { id: string; title: string; icon: FlatIconName; items: { k: string; v: string[] }[] }[] = [
    {
      id: "tentang",
      title: "Tentang kamu",
      icon: "cap",
      items: [
        { k: "Kuliah", v: [joinOf([lbl(LEVELS, p?.level), p?.level && HAS_SEMESTER.includes(p.level) ? lower(lbl(SEMESTERS, p?.semester)) : null])].filter((x): x is string => !!x) },
        { k: "Jurusan", v: [joinOf([p?.program || null, field], " · ")].filter((x): x is string => !!x) },
        { k: "Waktu belajar", v: [joinOf([p?.dailyMinutes ? `${p.dailyMinutes} menit sehari` : null, lower(lbl(STUDY_TIMES, p?.studyTime))])].filter((x): x is string => !!x) },
      ],
    },
    {
      id: "target",
      title: "Targetmu",
      icon: "target",
      items: [
        { k: "Tujuan", v: lbls(GOALS, p?.goals) },
        { k: "Bentuk ujian", v: [joinOf(lbls(EXAM_TYPES, p?.examTypes))].filter((x): x is string => !!x) },
        { k: "Yang menghambat", v: lbls(STRUGGLES, p?.struggles) },
      ],
    },
    {
      id: "ai",
      title: "Cara AI menjelaskan",
      icon: "chat",
      items: [
        { k: "Penjelasan", v: lbls(STYLES, p?.styles) },
        { k: "Gaya bahasa", v: [lbl(TONES, p?.tone)].filter((x): x is string => !!x) },
        { k: "Contoh dari minat", v: [joinOf(lbls(INTERESTS, p?.interests))].filter((x): x is string => !!x) },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-[880px]">
      {/* Header profil langsung di latar halaman, tanpa pita & tanpa kartu (pemilik: "gak usah dikasi card, nyatu sama
          background"). Tokohnya = avatar pengguna yang dikelilingi CINCIN LEVEL hijau (permintaan pemilik: "level itu
          jadi ring di profile user", "bisa warna hijau"). HP: rata tengah; layar lebar: avatar di kiri. */}
      <section className="fade-up mb-9 pt-2 sm:pt-4">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:gap-8 sm:text-left">
          <AvatarPicker
            id={String(user._id)}
            name={user.name}
            v={user.avatarAt ?? 0}
            level={lvl.level}
            pct={levelPct}
            xpLabel={`${formatNumber(lvl.current)} / ${formatNumber(lvl.needed)} XP`}
            debug={debug}
          />
          <div className="w-full min-w-0 flex-1">
            <h1 className="truncate text-[26px] font-bold leading-tight sm:text-[30px]">{user.name}</h1>
            <p className="mt-1 truncate text-[14px] text-muted" title={`${user.email} · Bergabung ${joined}`}>
              {user.email}
            </p>
            {user.university && (
              <p className="mt-3 flex justify-center sm:justify-start">
                <span className="flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-raised px-3 py-1 text-[13px] font-semibold" title={user.university}>
                  <GraduationCap className="size-4 shrink-0 text-muted" strokeWidth={2.2} /> <span className="truncate">{user.university}</span>
                </span>
              </p>
            )}
            {/* Level: angka di teks (hijau, sewarna cincin), cincin di avatar = progresnya. Tanpa lencana di cincin &
                tanpa titik tengah (pemilik). Total XP tidak diulang di sini (sudah ada di Ringkasan). */}
            <p className="mt-4 font-display text-[19px] font-bold leading-tight text-success">Level {lvl.level}</p>
            <p className="tabular mt-0.5 text-[14px] text-muted">
              <b className="font-bold text-ink">{formatNumber(lvl.needed - lvl.current)} XP</b> lagi ke Level {lvl.level + 1}
            </p>
          </div>
        </div>
      </section>

      <div className="space-y-7">
        <StatGroup id="ringkasan" title="Ringkasan" items={overview} cols="lg:grid-cols-4" delay={80} />
        <StatGroup id="belajar" title="Belajar" items={study} cols="lg:grid-cols-4" delay={120} />

        {/* Preferensi AI: label + isi ringkas dalam satu kartu (bukan daftar baris panjang) */}
        <section className="fade-up" style={{ animationDelay: "160ms" }} aria-labelledby="preferensi">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="preferensi" className={sectionLabel}>
                Preferensi Belajar
              </h2>
              <p className="mt-0.5 text-sm text-muted">Dipakai AI untuk menyesuaikan penjelasan dan target harian.</p>
            </div>
            <Link href="/onboarding?edit=1" className="press flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary-soft">
              <Pencil className="size-4" strokeWidth={2.2} /> Ubah
            </Link>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {prefGroups.map((g) => (
              <div key={g.id} className={cn(panel, "p-5")}>
                <div className="flex items-center gap-3">
                  <FlatIcon name={g.icon} className="size-9 shrink-0" />
                  <h3 className="text-[16px] font-bold leading-tight">{g.title}</h3>
                </div>
                <dl className="mt-4 space-y-3.5">
                  {g.items.map((it) => (
                    <div key={it.k}>
                      <dt className="text-[12.5px] text-muted">{it.k}</dt>
                      <dd className="mt-0.5 text-[14px] font-semibold leading-snug">
                        {it.v.length > 1 ? (
                          // nilai jamak: tiap butir bertitik kecil supaya batas butir jelas saat teksnya turun baris
                          <ul className="space-y-1">
                            {it.v.map((v) => (
                              <li key={v} className="flex gap-2">
                                <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary/70" />
                                <span>{v}</span>
                              </li>
                            ))}
                          </ul>
                        ) : it.v.length ? (
                          it.v[0]
                        ) : (
                          <span className="font-normal text-muted">Belum diisi</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>

        {/* Pengaturan tampilan (per perangkat) */}
        <section className="fade-up" style={{ animationDelay: "200ms" }} aria-labelledby="tampilan">
          <h2 id="tampilan" className={sectionLabel}>
            Tampilan
          </h2>
          <p className="mb-3 mt-0.5 text-sm text-muted">Disimpan di perangkat ini, jadi HP dan laptop bisa berbeda.</p>
          <div className={cn(panel, "px-5 sm:px-7")}>
            <DisplaySettings />
          </div>
        </section>

        {/* Akun */}
        <section className="fade-up" style={{ animationDelay: "240ms" }} aria-labelledby="akun">
          <h2 id="akun" className={cn(sectionLabel, "mb-3")}>
            Akun
          </h2>
          <div className={cn(panel, "px-5 sm:px-7")}>
            <ProfileForm name={user.name} university={user.university ?? ""} universityCode={user.universityCode ?? ""} campus={campus} />
            <div className="divide-y divide-line border-t border-line">
              <Row title="Foto profil" desc="Tampil di Profil, bar atas, dan Leaderboard">
                <PhotoRow id={String(user._id)} name={user.name} v={user.avatarAt ?? 0} />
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
          </div>
        </section>
      </div>
    </div>
  );
}
