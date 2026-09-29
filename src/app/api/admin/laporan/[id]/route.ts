import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { adminFromSession, logAdmin } from "@/lib/admin";
import { Report } from "@/models/Report";

/** Tandai laporan kesalahan selesai / buka lagi (`{ resolved: boolean }`). Hanya admin. */
export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  const admin = await adminFromSession(session.userId);
  if (!admin) return jsonError("Tidak ditemukan", 404);
  const { resolved } = await req.json().catch(() => ({}));
  if (typeof resolved !== "boolean") return jsonError("Permintaan tidak valid");
  const report = await Report.findByIdAndUpdate(id, { $set: resolved ? { resolvedAt: new Date(), resolvedBy: admin._id } : { resolvedAt: null, resolvedBy: null } }).select("userId").lean();
  if (!report) return jsonError("Laporan tidak ditemukan", 404);
  logAdmin(admin._id, resolved ? "laporan-selesai" : "laporan-buka", report.userId);
  return NextResponse.json({ ok: true });
});
