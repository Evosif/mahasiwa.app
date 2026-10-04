import "server-only";
import { campusShortName, resolveCampus } from "./campuses";
import { ACTIVE_GUEST_MS } from "./guest-onboarding";
import type { Answers } from "./onboarding-draft";

/** Nama tampilan tamu: nama yang diketik, atau keterangan bila belum sempat mengisi. */
export const guestName = (a: Partial<Answers>) => a.name?.trim() || "(belum mengisi nama)";

/** Kampus tamu: singkatan resmi bila cocok dengan daftar, kalau tidak teks yang diketik. */
export function guestCampus(a: Partial<Answers>) {
  const campus = resolveCampus(a.universityCode, a.university);
  return campus ? campusShortName(campus) : a.university?.trim() || "";
}

/** Status tamu di /admin/onboarding. "Berhenti" = tidak aktif > 30 menit dan tidak jadi akun. */
export const GUEST_STATUS = {
  semua: "Semua",
  mengisi: "Sedang mengisi",
  berhenti: "Berhenti di tengah",
  akun: "Berhenti di layar akun",
  daftar: "Jadi akun baru",
  masuk: "Masuk ke akun lama",
} as const;
export type GuestStatus = keyof typeof GUEST_STATUS;

/** Batas "berhenti": tamu yang terakhir aktif sebelum waktu ini (ms) dianggap sudah pergi. */
export const idleCutoff = () => Date.now() - ACTIVE_GUEST_MS;

export const parseGuestStatus = (value?: string): GuestStatus => (value && value in GUEST_STATUS ? (value as GuestStatus) : "semua");

/** Filter Mongo untuk tamu yang mulai sejak `since` dengan status tertentu. */
export function guestFilter(status: GuestStatus, since: Date, until?: Date) {
  const idleBefore = new Date(Date.now() - ACTIVE_GUEST_MS);
  const base = { startedAt: { $gte: since, ...(until ? { $lt: until } : {}) } };
  switch (status) {
    case "mengisi": return { ...base, linked: false, lastAt: { $gte: idleBefore } };
    case "berhenti": return { ...base, linked: false, lastAt: { $lt: idleBefore }, "stepAt.account": { $exists: false } };
    case "akun": return { ...base, linked: false, lastAt: { $lt: idleBefore }, "stepAt.account": { $exists: true } };
    case "daftar": return { ...base, outcome: "daftar" };
    case "masuk": return { ...base, outcome: "masuk" };
    default: return base;
  }
}

type GuestLike = { linked?: boolean | null; outcome?: string | null; lastAt: Date; stepAt?: unknown };

/** Status satu tamu (sama dengan `GUEST_STATUS`, kecuali "semua"). */
export function guestStatusOf(g: GuestLike): Exclude<GuestStatus, "semua"> {
  if (g.outcome === "daftar") return "daftar";
  if (g.outcome === "masuk") return "masuk";
  if (Date.now() - g.lastAt.getTime() < ACTIVE_GUEST_MS) return "mengisi";
  return (g.stepAt as Record<string, unknown> | undefined)?.account ? "akun" : "berhenti";
}

/** Waktu tiap layar pertama kali dicapai, terurut (untuk garis waktu & lama di tiap layar). */
export function stepTimeline(stepAt: unknown) {
  const map = (stepAt ?? {}) as Record<string, Date | string>;
  return Object.entries(map)
    .map(([key, at]) => ({ key, at: new Date(at) }))
    .filter((s) => !Number.isNaN(s.at.getTime()))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** "12 Okt 14.32" (WIB) */
export const clock = (d: Date) => d.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
