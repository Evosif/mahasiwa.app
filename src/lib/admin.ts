import "server-only";
import { notFound, redirect } from "next/navigation";
import type { Types } from "mongoose";
import { getSession } from "./auth";
import { connectDB } from "./db";
import { memo, forget } from "./memo";
import { User } from "@/models/User";
import { AdminLog } from "@/models/AdminLog";
import { Report } from "@/models/Report";

/** Akun yang boleh membuka /admin (permintaan pemilik 2026-09-28). */
export const ADMIN_EMAILS = [
  "adiyaksa350@gmail.com",
  "adiyaksa900@gmail.com",
  "fikrimuhammad2007@gmail.com",
  "diezy23diezy23@gmail.com",
  "chankawai549@gmail.com",
];

export function isAdmin(email?: string | null) {
  return !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

/** Halaman admin: selain admin mendapat 404 biasa (bukan "tidak diizinkan") supaya halamannya tidak ketahuan ada. */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) notFound();
  await connectDB();
  const user = await User.findById(session.userId).select("email name streak lastActiveDate sessionVersion").lean();
  if (!user || !isAdmin(user.email)) notFound();
  // Sesi lama (kata sandi diganti / paksa keluar) tidak boleh membuka dasbor admin, sama seperti requireUser
  if ((user.sessionVersion ?? 0) !== (session.sv ?? 0)) redirect("/api/auth/logout");
  return user;
}

/** Untuk route handler admin: data admin, atau null (rute membalas 404 seolah tidak ada). */
export async function adminFromSession(userId: string) {
  const user = await User.findById(userId).select("email name").lean();
  return user && isAdmin(user.email) ? user : null;
}

/** Catat tindakan admin (tidak ditunggu; pencatatan tidak boleh menggagalkan tindakannya). */
export function logAdmin(adminId: Types.ObjectId | string, action: string, targetId: Types.ObjectId | string | null = null, detail = "") {
  AdminLog.create({ adminId, action, targetId, detail: detail.slice(0, 500) }).catch(() => {});
}

/** Blokir sementara yang sudah lewat dibersihkan supaya pengguna tampil lagi di peringkat & daftar "Diblokir". */
export async function clearExpiredBans() {
  await User.updateMany({ bannedUntil: { $ne: null, $lte: new Date() } }, { $set: { bannedAt: null, bannedUntil: null, banReason: "" } });
}

/** Angka kecil di sidebar admin (mis. laporan yang belum ditangani). */
export async function adminCounts() {
  const laporan = await Report.countDocuments({ resolvedAt: null });
  return { "/admin/laporan": laporan };
}

/**
 * Akun yang dikecualikan dari analisa supaya datanya bersih: akun admin + akun yang ditandai "akun uji" (User.internal).
 * Di-cache 1 menit; `forgetInternal()` setelah admin mengubah tanda.
 */
export function internalIds(): Promise<Types.ObjectId[]> {
  return memo("admin:internal", 60_000, async () =>
    (await User.find({ $or: [{ email: { $in: ADMIN_EMAILS } }, { internal: true }] }).select("_id").lean()).map((u) => u._id as Types.ObjectId),
  );
}
export const forgetInternal = () => forget("admin:internal");
