import { withAuth, jsonError } from "@/lib/api";
import { adminFromSession, logAdmin } from "@/lib/admin";
import { GUEST_STATUS, guestCampus, guestFilter, guestStatusOf, parseGuestStatus } from "@/lib/admin-guests";
import { parseRange } from "@/lib/admin-stats";
import { toCsv } from "@/lib/csv";
import { dayWIB, startOfDayWIB, todayWIB } from "@/lib/date";
import { DEVICE_LABELS, sourceLabel } from "@/lib/guest-onboarding";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { STEP_LABELS, type Answers } from "@/lib/onboarding-draft";
import { GuestOnboarding } from "@/models/GuestOnboarding";
import { User } from "@/models/User";

const label = (list: readonly { key: string; label: string }[], key?: string) => (key ? (list.find((x) => x.key === key)?.label ?? key) : "");
const labels = (list: readonly { key: string; label: string }[], keys?: string[]) => (keys ?? []).map((k) => label(list, k)).join("; ");
const when = (d?: Date | null) => (d ? `${dayWIB(d)} ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}` : "");

/** Ekspor tamu kenalan (sesuai rentang & status di /admin/onboarding) sebagai CSV, lengkap dengan semua jawaban. Hanya admin; selain itu 404. */
export const GET = withAuth(async (req, session) => {
  const admin = await adminFromSession(session.userId);
  if (!admin) return jsonError("Tidak ditemukan", 404);
  const params = new URL(req.url).searchParams;
  const range = parseRange(params.get("rentang") ?? undefined);
  const status = parseGuestStatus(params.get("status") ?? undefined);
  const guests = await GuestOnboarding.find(guestFilter(status, startOfDayWIB(todayWIB(range - 1)))).sort({ startedAt: -1 }).limit(20000).lean();
  const users = await User.find({ _id: { $in: guests.map((g) => g.userId).filter(Boolean) } }).select("email name").lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const head = [
    "Mulai (WIB)", "Terakhir aktif", "Kunjungan", "Status", "Layar terakhir", "Sampai layar akun", "Percobaan daftar", "Galat daftar",
    "Sumber", "Browser aplikasi", "Perangkat", "Perujuk", "Halaman masuk", "UTM source", "UTM medium", "UTM campaign",
    "Nama", "Kampus", "Program studi", "Jenjang", "Semester", "Bidang", "Tujuan", "Bentuk ujian", "Hambatan", "Minat",
    "Target harian (menit)", "Waktu belajar", "Gaya penjelasan", "Gaya bahasa", "Email akun", "Nama akun",
  ];
  const rows = guests.map((g) => {
    const a = (g.answers ?? {}) as Partial<Answers>;
    const utm = (g.utm ?? {}) as Record<string, string>;
    const user = g.userId ? byId.get(String(g.userId)) : undefined;
    return [
      when(g.startedAt), when(g.lastAt), g.visits, GUEST_STATUS[guestStatusOf(g)], STEP_LABELS[(g.step ?? "welcome") as keyof typeof STEP_LABELS] ?? g.step,
      (g.stepAt as Record<string, unknown> | undefined)?.account ? "ya" : "tidak", g.accountAttempts, (g.accountErrors ?? []).join(" | "),
      sourceLabel(g.source || "langsung"), g.inApp ? sourceLabel(g.inApp) : "", DEVICE_LABELS[g.device ?? "hp"] ?? g.device, g.referrer, g.landing,
      utm.source, utm.medium, utm.campaign,
      a.name, guestCampus(a), a.program, label(LEVELS, a.level), label(SEMESTERS, a.semester), label(FIELDS, a.field),
      labels(GOALS, a.goals), labels(EXAM_TYPES, a.examTypes), labels(STRUGGLES, a.struggles), labels(INTERESTS, a.interests),
      a.dailyMinutes ? (DAILY.find((d) => d.minutes === a.dailyMinutes)?.minutes ?? a.dailyMinutes) : "", label(STUDY_TIMES, a.studyTime), labels(STYLES, a.styles), label(TONES, a.tone),
      user?.email ?? "", user?.name ?? "",
    ];
  });
  logAdmin(admin._id, "ekspor", null, `${guests.length} tamu kenalan · ${GUEST_STATUS[status]} · ${range} hari`);
  return new Response(toCsv(head, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="kenalan-tamu-${status}-${dayWIB()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
