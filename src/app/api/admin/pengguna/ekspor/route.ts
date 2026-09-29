import { withAuth, jsonError } from "@/lib/api";
import { adminFromSession, logAdmin } from "@/lib/admin";
import { USER_STATUS, parseStatus, userFilter } from "@/lib/admin-users";
import { campusShortName, resolveCampus } from "@/lib/campuses";
import { FIELDS, LEVELS } from "@/lib/onboarding";
import { banActive } from "@/lib/moderation";
import { levelFromXp } from "@/lib/xp";
import { dayWIB } from "@/lib/date";
import { User } from "@/models/User";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Tanda kutip untuk koma/baris baru; awalan = + - @ dinetralkan supaya tidak dijalankan sebagai rumus di Excel
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const label = (list: readonly { key: string; label: string }[], key: unknown) => list.find((x) => x.key === key)?.label ?? "";

/** Ekspor daftar pengguna (sesuai filter di /admin/pengguna) sebagai CSV. Hanya admin; selain itu 404. */
export const GET = withAuth(async (req, session) => {
  const admin = await adminFromSession(session.userId);
  if (!admin) return jsonError("Tidak ditemukan", 404);
  const params = new URL(req.url).searchParams;
  const status = parseStatus(params.get("status") ?? undefined);
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const users = await User.find(await userFilter(status, q))
    .sort({ createdAt: -1 })
    .limit(20000)
    .select("name email university universityCode preferences xp streak lastActiveDate createdAt onboarded bannedAt bannedUntil hideFromBoard")
    .lean();

  const head = ["Nama", "Email", "Kampus", "Jenjang", "Bidang", "XP", "Level", "Streak", "Terakhir dapat XP", "Bergabung", "Onboarding", "Diblokir", "Disembunyikan"];
  const rows = users.map((u) => {
    const campus = resolveCampus(u.universityCode, u.university);
    return [
      u.name, u.email, campus ? campusShortName(campus) : u.university, label(LEVELS, u.preferences?.level), label(FIELDS, u.preferences?.field),
      u.xp, levelFromXp(u.xp).level, u.streak, u.lastActiveDate, dayWIB(u.createdAt), u.onboarded ? "ya" : "tidak",
      banActive(u) ? "ya" : "tidak", u.hideFromBoard ? "ya" : "tidak",
    ];
  });
  const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  logAdmin(admin._id, "ekspor", null, `${users.length} pengguna · ${USER_STATUS[status]}${q ? ` · "${q}"` : ""}`);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pengguna-${status}-${dayWIB()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
