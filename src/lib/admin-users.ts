import "server-only";
import { SEGMENTS, segmentIds, type Segment } from "./admin-segments";
import { internalIds } from "./admin";
import { escapeRegex } from "./utils";

/** Filter status di /admin/pengguna (juga dipakai ekspor CSV). Segmen keterlibatan dari src/lib/admin-segments.ts. */
export const USER_STATUS = {
  semua: "Semua",
  ...Object.fromEntries(Object.entries(SEGMENTS).map(([k, v]) => [k, v.label])),
  "belum-onboarding": "Belum onboarding",
  diblokir: "Diblokir",
  disembunyikan: "Disembunyikan dari peringkat",
  uji: "Akun admin & uji",
} as Record<"semua" | Segment | "belum-onboarding" | "diblokir" | "disembunyikan" | "uji", string>;
export type UserStatus = keyof typeof USER_STATUS;
export const parseStatus = (s?: string): UserStatus => (s && s in USER_STATUS ? (s as UserStatus) : "semua");

export const USER_SORTS = {
  baru: { label: "Terbaru", sort: { createdAt: -1 } },
  aktif: { label: "Terakhir aktif", sort: { lastActiveDate: -1, updatedAt: -1 } },
  xp: { label: "XP terbanyak", sort: { xp: -1 } },
  streak: { label: "Streak", sort: { streak: -1, xp: -1 } },
} as const;
export type UserSort = keyof typeof USER_SORTS;
export const parseSort = (s?: string): UserSort => (s && s in USER_SORTS ? (s as UserSort) : "baru");

/** Filter MongoDB untuk status + kata kunci (nama, email, kampus). */
export async function userFilter(status: UserStatus, q = ""): Promise<Record<string, unknown>> {
  const and: Record<string, unknown>[] = [];
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    and.push({ $or: [{ name: re }, { email: re }, { university: re }] });
  }
  if (status in SEGMENTS) and.push({ _id: { $in: await segmentIds(status as Segment) } });
  if (status === "belum-onboarding") and.push({ onboarded: false });
  if (status === "diblokir") and.push({ bannedAt: { $ne: null } });
  if (status === "disembunyikan") and.push({ hideFromBoard: true });
  if (status === "uji") and.push({ _id: { $in: await internalIds() } });
  return and.length ? { $and: and } : {};
}
