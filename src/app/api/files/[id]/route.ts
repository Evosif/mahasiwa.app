import { readFile } from "node:fs/promises";
import { withAuth, jsonError } from "@/lib/api";
import { Material } from "@/models/Material";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const m = await Material.findOne({ _id: id, userId: session.userId }).select("filePath fileName mimeType").lean();
  if (!m?.filePath) return jsonError("File tidak ditemukan", 404);
  const data = await readFile(m.filePath).catch(() => null);
  if (!data) return jsonError("File asli sudah tidak tersedia di server. Isi materi tetap tersimpan; upload ulang bila butuh file aslinya.", 404);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": m.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(m.fileName ?? "materi")}`,
    },
  });
});
