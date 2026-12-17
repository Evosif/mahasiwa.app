import "server-only";
import type { Types } from "mongoose";
import { GuestOnboarding } from "@/models/GuestOnboarding";

/** Tamu dianggap "sedang mengisi" bila terakhir aktif kurang dari ini; lewat itu = berhenti. */
export const ACTIVE_GUEST_MS = 30 * 60_000;

/** Browser di dalam aplikasi lain (tautan Instagram/TikTok dibuka di aplikasinya, bukan di Chrome/Safari). */
export function inAppBrowser(ua: string) {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/TikTok|musical_ly|BytedanceWebview/i.test(ua)) return "tiktok";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/Line\//i.test(ua)) return "line";
  if (/Snapchat/i.test(ua)) return "snapchat";
  if (/Twitter/i.test(ua)) return "x";
  return "";
}

/** Asal kunjungan: `utm_source` bila ada, lalu domain perujuk, lalu jenis browser di dalam aplikasi, sisanya "langsung". */
export function sourceOf({ utm, referrer, inApp, host }: { utm: string; referrer: string; inApp: string; host: string }) {
  const fromUtm = utm.trim().toLowerCase().slice(0, 40);
  if (fromUtm) return fromUtm;
  let ref = "";
  try {
    ref = referrer ? new URL(referrer).hostname.toLowerCase() : "";
  } catch {}
  if (ref) {
    if (ref === host || ref.endsWith("." + host)) return "situs"; // dari halaman depan mahasiswa.app sendiri
    if (/instagram\.com$/.test(ref)) return "instagram";
    if (/tiktok\.com$/.test(ref)) return "tiktok";
    if (/(facebook|fb)\.com$|fb\.me$/.test(ref)) return "facebook";
    if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(ref)) return "x";
    if (/whatsapp\.com$|wa\.me$/.test(ref)) return "whatsapp";
    if (/(^|\.)google\./.test(ref)) return "google";
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(ref)) return "youtube";
    if (/(^|\.)t\.me$|telegram\./.test(ref)) return "telegram";
    return ref.replace(/^www\./, "").slice(0, 40);
  }
  return inApp || "langsung";
}

const SOURCE_LABELS: Record<string, string> = {
  instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp", facebook: "Facebook", x: "X (Twitter)", google: "Google",
  youtube: "YouTube", telegram: "Telegram", line: "LINE", snapchat: "Snapchat", situs: "Halaman depan mahasiswa.app", langsung: "Langsung / tanpa perujuk",
};
export const sourceLabel = (s: string) => SOURCE_LABELS[s] ?? s;

export const DEVICE_LABELS: Record<string, string> = { hp: "HP", tablet: "Tablet", desktop: "Laptop / PC" };

/**
 * Tautkan catatan tamu ke akunnya setelah kenalan disimpan. `applied` = jawabannya dipakai akun baru ("daftar");
 * bukan = akun lama yang masuk, jawaban tamu dibuang ("masuk"). Tidak pernah menggagalkan permintaan aslinya.
 */
export async function linkGuest(gid: unknown, userId: Types.ObjectId | string, applied: boolean) {
  if (typeof gid !== "string" || !/^[A-Za-z0-9-]{16,64}$/.test(gid)) return;
  const now = new Date();
  await GuestOnboarding.updateOne(
    { gid, linked: { $ne: true } },
    { $set: { linked: true, outcome: applied ? "daftar" : "masuk", userId, linkedAt: now, lastAt: now }, ...(applied ? { $min: { "stepAt.done": now } } : {}) },
  ).catch(() => {});
}
