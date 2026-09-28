import Link from "next/link";
import { BookOpen, GraduationCap, Mail, Pencil, Target, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { levelFromXp } from "@/lib/xp";
import { DAILY, FIELDS, GOALS, LEVELS, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { formatDate } from "@/lib/utils";
import { IconChip, PageHeader } from "@/components/ui";
import { Material } from "@/models/Material";
import { QuizAttempt } from "@/models/Quiz";
import { AccountActions, AvatarPicker, ProfileForm } from "./ProfileClient";
import { DisplaySettings } from "./DisplaySettings";

export const metadata = { title: "Profil" };

const lbl = <T extends { key: string; label: string }>(list: readonly T[], k?: string | null) => list.find((x) => x.key === k)?.label ?? "–";

const panel = "rounded-3xl border border-line bg-card";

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

export default async function ProfilPage() {
  const user = await requireUser();
  const [materials, quizzes] = await Promise.all([
    Material.countDocuments({ userId: user._id }),
    QuizAttempt.countDocuments({ userId: user._id }),
  ]);
  const lvl = levelFromXp(user.xp);
  const p = user.preferences;

  const stats = [
    { label: "Total Materi", value: materials, icon: BookOpen, tone: "primary" as const },
    { label: "Kuis Dikerjakan", value: quizzes, icon: Target, tone: "info" as const },
    { label: "Total XP", value: user.xp, icon: Zap, tone: "sun" as const },
  ];

  const prefs = [
    { k: "Jenjang", v: lbl(LEVELS, p?.level) },
    { k: "Bidang", v: lbl(FIELDS, p?.field) },
    { k: "Target harian", v: DAILY.find((d) => d.minutes === p?.dailyMinutes)?.desc ?? "–" },
    { k: "Waktu belajar", v: lbl(STUDY_TIMES, p?.studyTime) },
    { k: "Tujuan", v: (p?.goals ?? []).map((g) => lbl(GOALS, g)).join(", ") || "–" },
    { k: "Cara AI menjelaskan", v: (p?.styles ?? []).map((s) => lbl(STYLES, s)).join(", ") || "–" },
    { k: "Gaya bahasa AI", v: lbl(TONES, p?.tone) },
  ];

  return (
    <div className="stagger mx-auto max-w-[880px]">
      <PageHeader title="Profil" description="Kelola informasi dan preferensi akun kamu" />

      {/* Identitas */}
      <div className={`${panel} flex items-center gap-4 p-5 sm:gap-6 sm:p-8`}>
        <AvatarPicker id={String(user._id)} name={user.name} v={user.avatarAt ?? 0} />
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold sm:text-2xl">{user.name}</h2>
          <p className="mt-1 flex items-center gap-2 text-muted">
            <Mail className="size-4 shrink-0" />
            <span className="truncate">{user.email}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-sun-soft px-2.5 py-1 text-sun">
              Level {lvl.level} · {lvl.title}
            </span>
            {user.university && (
              <span className="flex items-center gap-1 rounded-full bg-raised px-2.5 py-1 text-muted">
                <GraduationCap className="size-3.5" /> {user.university}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Statistik */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className={`${panel} lift-quiet group flex items-center gap-4 p-5`}>
            <IconChip tone={s.tone} className="size-12">
              <s.icon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="truncate text-sm text-muted">{s.label}</p>
              <p className="text-xl font-bold leading-tight">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Pengaturan profil */}
      <section className={`${panel} mt-5 p-5 sm:p-7`}>
        <h2 className="text-xl font-bold">Pengaturan Profil</h2>
        <ProfileForm name={user.name} university={user.university ?? ""} universityCode={user.universityCode ?? ""} />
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
          <Row title="Keluar" desc="Keluar dari akun di perangkat ini">
            <AccountActions />
          </Row>
        </div>
      </section>
    </div>
  );
}
