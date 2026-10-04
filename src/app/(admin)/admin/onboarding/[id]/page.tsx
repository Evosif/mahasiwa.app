import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { GUEST_STATUS, clock, guestCampus, guestName, guestStatusOf, stepTimeline } from "@/lib/admin-guests";
import { DEVICE_LABELS, sourceLabel } from "@/lib/guest-onboarding";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { STEP_LABELS, type Answers } from "@/lib/onboarding-draft";
import { duration } from "@/lib/usage";
import { formatNumber } from "@/lib/utils";
import { GuestOnboarding } from "@/models/GuestOnboarding";
import { User } from "@/models/User";
import { AdminHeader, Pill, Section } from "../../ui";

export const metadata = { title: "Admin · Detail Tamu" };
export const dynamic = "force-dynamic";

const one = (list: readonly { key: string; label: string }[], key?: string) => (key ? (list.find((x) => x.key === key)?.label ?? key) : "");
const many = (list: readonly { key: string; label: string }[], keys?: string[]) => (keys ?? []).map((k) => one(list, k)).join(", ");
const TONE = { daftar: "success", masuk: "info", mengisi: "sun", akun: "danger", berhenti: "muted" } as const;

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([name, value]) => (
        <div key={name} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[170px_1fr]">
          <dt className="text-muted">{name}</dt>
          <dd className="min-w-0 break-words font-medium">{value || <span className="font-normal text-muted">Belum diisi</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Satu tamu kenalan: semua jawaban yang diketik/dipilih, jejak layar dengan waktunya, asal kunjungan, dan akun yang terbentuk. */
export default async function GuestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const g = await GuestOnboarding.findById(id).lean();
  if (!g) notFound();
  const user = g.userId ? await User.findById(g.userId).select("name email").lean() : null;

  const a = (g.answers ?? {}) as Partial<Answers>;
  const utm = (g.utm ?? {}) as Record<string, string>;
  const st = guestStatusOf(g);
  const line = stepTimeline(g.stepAt);
  const daily = DAILY.find((d) => d.minutes === a.dailyMinutes);
  const name = (key: string) => (key === "done" ? "Akun dibuat" : (STEP_LABELS[key as keyof typeof STEP_LABELS] ?? key));

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/admin/onboarding" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink">
        <ArrowLeft className="size-4" /> Kenalan Tamu
      </Link>
      <AdminHeader title={guestName(a)} desc={`Mulai ${clock(g.startedAt)} WIB · terakhir aktif ${clock(g.lastAt)} WIB`}>
        <Pill tone={TONE[st]}>{GUEST_STATUS[st]}</Pill>
      </AdminHeader>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="jawaban" title="Jawaban" desc="Isian terakhir tamu ini (yang diketik/dipilih sampai layar terakhirnya).">
          <Rows
            rows={[
              ["Nama panggilan", a.name],
              ["Kampus", guestCampus(a)],
              ["Program studi", a.program],
              ["Jenjang", one(LEVELS, a.level)],
              ["Semester", one(SEMESTERS, a.semester)],
              ["Bidang", one(FIELDS, a.field)],
              ["Tujuan belajar", many(GOALS, a.goals)],
              ["Bentuk soal ujian", many(EXAM_TYPES, a.examTypes)],
              ["Yang menghambat", many(STRUGGLES, a.struggles)],
              ["Minat di luar kuliah", many(INTERESTS, a.interests)],
              ["Target harian", daily ? `${daily.label} (${daily.desc})` : ""],
              ["Waktu belajar", one(STUDY_TIMES, a.studyTime)],
              ["Gaya penjelasan", many(STYLES, a.styles)],
              ["Gaya bahasa AI", one(TONES, a.tone)],
            ]}
          />
        </Section>

        <div className="space-y-5">
          <Section id="jejak" title="Jejak layar" desc="Kapan tiap layar pertama kali dibuka, dan berapa lama sejak layar sebelumnya.">
            {line.length === 0 ? (
              <p className="text-sm text-muted">Belum ada layar tercatat.</p>
            ) : (
              <ol className="space-y-2 text-sm">
                {line.map((s, i) => {
                  const gap = i ? (s.at.getTime() - line[i - 1].at.getTime()) / 1000 : null;
                  return (
                    <li key={s.key} className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">
                        <span className="mr-2 inline-block w-5 text-right text-xs tabular-nums text-muted">{i + 1}.</span>
                        {name(s.key)}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted">
                        {clock(s.at)}
                        {gap !== null && <span className="ml-2 text-xs">{gap > 1800 ? `(kembali lagi setelah ${duration(gap)})` : `+${duration(gap)}`}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>

          <Section id="akun" title="Akun">
            <Rows
              rows={[
                [
                  "Hasil",
                  g.outcome === "daftar"
                    ? "Jadi akun baru (jawaban dipakai sebagai profilnya)"
                    : g.outcome === "masuk"
                      ? "Masuk ke akun lama (jawaban tamu dibuang)"
                      : st === "mengisi"
                        ? "Masih mengisi"
                        : "Belum punya akun",
                ],
                [
                  "Akun",
                  user ? (
                    <Link href={`/admin/pengguna/${String(user._id)}`} className="text-primary hover:underline">
                      {user.name} · {user.email}
                    </Link>
                  ) : (
                    ""
                  ),
                ],
                ["Percobaan daftar", g.accountAttempts ? formatNumber(g.accountAttempts) : ""],
                ["Galat daftar", (g.accountErrors ?? []).join(" | ")],
              ]}
            />
          </Section>
        </div>
      </div>

      <Section id="asal" title="Asal & perangkat">
        <Rows
          rows={[
            ["Sumber", sourceLabel(g.source || "langsung")],
            ["Browser di dalam aplikasi", g.inApp ? sourceLabel(g.inApp) : ""],
            ["Perujuk (referrer)", g.referrer],
            ["Halaman masuk", g.landing],
            ["UTM", [utm.source && `source=${utm.source}`, utm.medium && `medium=${utm.medium}`, utm.campaign && `campaign=${utm.campaign}`].filter(Boolean).join(" · ")],
            ["Perangkat", DEVICE_LABELS[g.device ?? "hp"] ?? g.device],
            ["Dibuka dari layar utama (PWA)", g.standalone ? "Ya" : "Tidak"],
            ["Bahasa browser", g.lang],
            ["Berapa kali membuka", formatNumber(g.visits ?? 0)],
            ["Lama sejak mulai", duration(Math.max(0, (g.lastAt.getTime() - g.startedAt.getTime()) / 1000))],
          ]}
        />
      </Section>
    </div>
  );
}
