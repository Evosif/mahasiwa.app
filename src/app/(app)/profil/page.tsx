import type { CSSProperties } from "react";
import Link from "next/link";
import { GraduationCap, Mail, Pencil } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { bestStreak, levelFromXp, liveStreak, xpRank } from "@/lib/xp";
import { MASTERED_DAYS, STUDY_CARDS } from "@/lib/flashcards";
import { resolveCampus } from "@/lib/campuses";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import { todayWIB } from "@/lib/date";
import { CountUp } from "@/components/ui";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { MahaBandSide } from "@/components/MahaRig";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { Flashcard } from "@/models/Flashcard";
import { Activity } from "@/models/Activity";
import { AccountActions, AvatarPicker, BoardVisibility, DeleteAccount, PasswordChange, ProfileForm } from "./ProfileClient";
import { DisplaySettings } from "./DisplaySettings";

export const metadata = { title: "Profil" };

const lbl = <T extends { key: string; label: string }>(list: readonly T[], k?: string | null) => list.find((x) => x.key === k)?.label ?? "–";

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
      <FlatIcon name={icon} className="size-10 sm:size-11" />
      <span className="min-w-0">
        <span className="tabular block truncate text-[22px] font-bold leading-tight sm:text-2xl">
          {value === null ? (
            "—"
          ) : (
            <>
              {prefix}
              <CountUp value={value} delay={delay} />
            </>
          )}
          {unit && <span className="ml-1 text-[15px] font-semibold">{unit}</span>}
        </span>
        <span className="block truncate text-[13px] font-semibold">{label}</span>
        <span className="block truncate text-[12.5px] text-muted">{sub}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl p-3 sm:p-4";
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

/**
 * Cincin progres level (gaya sama dengan bilah "Target harian" di Dashboard, tapi bulat): lintasan abu `--raised`,
 * busur tebal `--flat-orange` berujung bulat dengan garis terang tipis di sisi luar isinya (seperti `.meter-fill::after`),
 * terisi dari atas searah jarum jam lewat `.ring-grow`. Ikon petir flat ada di tengah cincin. Kosong saat 0% (tanpa
 * busur), sama seperti meteran Dashboard; progres kecil tetap terlihat (min 6%).
 */
function LevelRing({ level, pct }: { level: number; pct: number }) {
  const R = 36;
  const C = 2 * Math.PI * R;
  // busur highlight di luar isi memakai radius sedikit lebih besar → kelilingnya sendiri supaya sudutnya sama persis
  const RH = R + 3.2;
  const CH = 2 * Math.PI * RH;
  const shown = pct > 0 ? Math.max(pct, 6) : 0;
  const len = (shown / 100) * C;
  const lenH = (shown / 100) * CH;
  const style = { "--circ": C } as CSSProperties;
  const styleH = { "--circ": CH } as CSSProperties;
  return (
    <div
      className="relative shrink-0"
      role="progressbar"
      aria-label={`Level ${level}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <svg viewBox="0 0 96 96" className="size-[84px] sm:size-[92px]" aria-hidden>
        <circle cx="48" cy="48" r={R} fill="none" stroke="var(--raised)" strokeWidth="12" />
        {shown > 0 && (
          <g transform="rotate(-90 48 48)">
            <circle
              cx="48"
              cy="48"
              r={R}
              fill="none"
              stroke="var(--flat-orange)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${C} ${C}`}
              strokeDashoffset={C - len}
              className="ring-grow"
              style={style}
            />
            {/* garis terang tipis di sisi luar isi cincin (padanan garis terang di bilah Target harian) */}
            <circle
              cx="48"
              cy="48"
              r={RH}
              fill="none"
              stroke="#fff"
              strokeOpacity=".4"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${CH} ${CH}`}
              strokeDashoffset={CH - lenH}
              className="ring-grow"
              style={styleH}
            />
          </g>
        )}
      </svg>
      <FlatIcon name="bolt" className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 sm:size-10" />
    </div>
  );
}

/**
 * Panel debug ring level untuk `?debug=true` (hanya tampil bila query `debug=true`): menampilkan cincin pada
 * beberapa persen (0, 5, 12, 25, 50, 75, 99) + nilai aria & panjang busur yang dihitung server, untuk mengecek
 * sudut, skala, dan animasi `.ring-grow` tanpa mengubah XP akun.
 */
function RingDebug({ account }: { account: { xp: number; level: number; pct: number } }) {
  const pcts = [0, 5, 12, 25, 50, 75, 99];
  const R = 36;
  const C = 2 * Math.PI * R;
  return (
    <section className="fade-up mb-6 rounded-3xl border-2 border-dashed border-primary bg-primary-soft p-4 sm:p-5" aria-label="Debug ring level">
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-primary">?debug=true · Ring level</p>
      <p className="mt-1 text-[12.5px] text-muted">
        Cincin contoh di beberapa persen; hapus <code className="rounded bg-card px-1">?debug=true</code> dari URL untuk menutup.
        Cek di DevTools: elemen <code className="rounded bg-card px-1">[role=&quot;progressbar&quot;]</code> → circle ke-2 (oranye) &
        ke-3 (highlight putih) harus punya <code className="rounded bg-card px-1">fractionPct</code> = persen di bawah + 6 poin (bila &lt; 6).
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {pcts.map((pct) => {
          const shown = pct > 0 ? Math.max(pct, 6) : 0;
          const off = C - (shown / 100) * C;
          const offH = 2 * Math.PI * (R + 3.2) * (1 - shown / 100);
          return (
            <div key={pct} className="flex flex-col items-center gap-1 rounded-2xl border-2 border-line bg-card p-3">
              <div className="text-[12px] font-bold tabular">pct {pct}%</div>
              <LevelRing level={pct} pct={pct} />
              <div className="tabular text-center text-[10.5px] leading-tight text-muted">
                aria-valuenow={pct}
                <br />
                busur {off.toFixed(1)} / {C.toFixed(1)}
                <br />
                highlight {offH.toFixed(1)} / {(2 * Math.PI * (R + 3.2)).toFixed(1)}
                <br />
                tampil {shown}%
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 rounded-2xl border-2 border-line bg-card p-3 text-[12px] tabular text-muted">
        <b className="text-ink">Data akun:</b> xp={account.xp} · level={account.level} · pct={account.pct} · circumference r36={C.toFixed(3)} · r39.2={(2 * Math.PI * (R + 3.2)).toFixed(3)}
      </div>
    </section>
  );
}

/** Apakah query `?debug=true` aktif (searchParams Next 16 berupa Promise). */
async function isDebug(searchParams?: Promise<{ debug?: string }>) {
  const sp = searchParams ? await searchParams : {};
  return sp.debug === "true" || sp.debug === "1";
}

export default async function ProfilPage({ searchParams }: { searchParams?: Promise<{ debug?: string }> }) {
  const user = await requireUser();
  const [materials, quizAgg, cards, mastered, acts, board] = await Promise.all([
    Material.find({ userId: user._id }).select("readChapters").lean(),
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
  const quiz = quizAgg[0];
  const levelPct = Math.round(lvl.progress * 100);
  const joined = new Date(user.createdAt).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  const debug = await isDebug(searchParams);

  const overview: StatProps[] = [
    { icon: "flame", label: "Streak", value: streak, unit: "hari", sub: `Rekor ${formatNumber(Math.max(bestStreak([...activeDays, ...(user.frozenDays ?? [])]), streak))} hari`, href: "/streak" },
    { icon: "bolt", label: "Total XP", value: user.xp, sub: `+${formatNumber(weekXp)} XP 7 hari terakhir` },
    { icon: "trophy", label: "Peringkat", value: board.rank || null, prefix: "#", sub: board.rank ? `dari ${formatNumber(Math.max(board.total, board.rank))} mahasiswa` : "Kumpulkan XP dulu", href: "/leaderboard?p=semua" },
    { icon: "calendar", label: "Hari aktif", value: activeDays.size, unit: "hari", sub: `Sejak ${formatDate(user.createdAt)}` },
  ];
  const study: StatProps[] = [
    { icon: "book", label: "Materi", value: materials.length, sub: `${formatNumber(chaptersRead)} bab selesai dibaca` },
    { icon: "target", label: "Kuis dikerjakan", value: quiz?.n ?? 0, sub: quiz?.avg != null ? `Rata-rata nilai ${Math.round(quiz.avg * 100)}` : "Belum ada kuis" },
    { icon: "cards", label: "Kartu dikuasai", value: mastered, sub: `dari ${formatNumber(cards)} flashcard` },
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
    <div className="mx-auto max-w-[880px]">
      {/* Debug ring level lewat query URL ?debug=true (tidak tampil di pemakaian normal) */}
      {debug && <RingDebug account={{ xp: user.xp, level: lvl.level, pct: levelPct }} />}
      {/* Pita jingga: avatar & identitas di kiri, Maha berpose `profile` di depan kamera tripod di kanan (rig gerak
          MahaBandSide, adegan `profile`: naik → menoleh ke kamera → dua jepretan kilat + kedip → menatap depan). */}
      <section className="fade-up relative mb-8 overflow-hidden rounded-[28px] bg-primary text-on-primary sm:min-h-[214px]">
        <div className="relative z-10 flex flex-col gap-4 px-5 pb-6 pt-6 pr-[7.5rem] sm:flex-row sm:items-center sm:gap-5 sm:px-8 sm:pb-8 sm:pt-8 sm:pr-[14.75rem] lg:pr-[17.25rem]">
          <AvatarPicker id={String(user._id)} name={user.name} v={user.avatarAt ?? 0} />
          <div className="min-w-0 flex-1">
            <p className="font-sans text-[11.5px] font-bold uppercase tracking-[0.08em] text-white/85">Bergabung {joined}</p>
            <h1 className="mt-1 truncate text-[23px] font-bold leading-tight text-white sm:text-[26px] lg:text-[30px]">{user.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-white">
              <Mail className="size-4 shrink-0" strokeWidth={2.2} />
              <span className="truncate">{user.email}</span>
            </p>
            {user.university && (
              <p className="mt-2.5 flex">
                <span className="flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-bold text-white" title={user.university}>
                  <GraduationCap className="size-4 shrink-0" strokeWidth={2.2} /> <span className="truncate">{user.university}</span>
                </span>
              </p>
            )}
          </div>
        </div>
        <MahaBandSide pose="profile" />
      </section>

      <div className="space-y-7">
        <StatGroup
          id="ringkasan"
          title="Ringkasan"
          items={overview}
          cols="lg:grid-cols-4"
          delay={80}
        >
          {/* Progres level di Ringkasan: cincin bulat gaya bilah "Target harian" Dashboard (busur tebal bulat +
              garis terang di sisi luar isinya, ikon petir flat di tengah cincin) */}
          <div className={cn(panel, "mt-4 flex items-center gap-4 p-4 sm:gap-5 sm:p-5")}>
            <LevelRing level={lvl.level} pct={levelPct} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate font-display text-[19px] font-bold leading-none">Level {lvl.level}</p>
                <p className="tabular shrink-0 text-[13px] font-semibold text-muted">
                  {formatNumber(lvl.current)} / {formatNumber(lvl.needed)} XP
                </p>
              </div>
              <p className="mt-2 truncate text-[12.5px] text-muted">
                {formatNumber(lvl.needed - lvl.current)} XP lagi ke Level {lvl.level + 1}
              </p>
            </div>
          </div>
        </StatGroup>
        <StatGroup id="belajar" title="Belajar" items={study} cols="sm:grid-cols-3" delay={120} />

        {/* Preferensi AI: label + isi ringkas dalam satu kartu (bukan daftar baris panjang) */}
        <section className="fade-up" style={{ animationDelay: "160ms" }} aria-labelledby="preferensi">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="preferensi" className={sectionLabel}>
                Preferensi Belajar
              </h2>
              <p className="mt-0.5 text-sm text-muted">Dipakai AI untuk menyesuaikan penjelasan dan target harian</p>
            </div>
            <Link href="/onboarding?edit=1" className="press flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary-soft">
              <Pencil className="size-4" strokeWidth={2.2} /> Ubah
            </Link>
          </div>
          <dl className={cn(panel, "grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3")}>
            {prefs.map((x) => (
              <div key={x.k} className="min-w-0">
                <dt className="text-[12.5px] text-muted">{x.k}</dt>
                <dd className="mt-0.5 font-semibold leading-snug">{x.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Pengaturan tampilan (per perangkat) */}
        <section className="fade-up" style={{ animationDelay: "200ms" }} aria-labelledby="tampilan">
          <h2 id="tampilan" className={sectionLabel}>
            Tampilan
          </h2>
          <p className="mb-3 mt-0.5 text-sm text-muted">Disimpan di perangkat ini — HP dan laptop bisa berbeda.</p>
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
