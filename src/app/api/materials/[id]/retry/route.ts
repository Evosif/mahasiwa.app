import { NextResponse, after } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { STALE_MS, processMaterial } from "@/lib/study";
import { Material } from "@/models/Material";

/**
 * Proses ulang materi: "Coba lagi" setelah gagal, atau "Buat ulang semua catatan". Tidak dimulai dua kali bila proses
 * sebelumnya masih berjalan. Materi yang belum pernah berhasil diproses juga mendapat judul dari AI (seperti unggahan baru).
 */
export const POST = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const busySince = new Date(Date.now() - STALE_MS);
  const m = await Material.findOneAndUpdate(
    { _id: id, userId: session.userId, $or: [{ status: { $ne: "processing" } }, { updatedAt: { $lt: busySince } }] },
    { status: "processing", error: null },
  )
    .select("summary")
    .lean();
  if (!m) {
    if (await Material.exists({ _id: id, userId: session.userId })) return NextResponse.json({ ok: true }); // masih diproses
    return jsonError("Materi tidak ditemukan", 404);
  }
  after(() => processMaterial(id, { autoTitle: !m.summary }));
  return NextResponse.json({ ok: true });
});
