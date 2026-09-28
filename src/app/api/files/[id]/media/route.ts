import path from "node:path";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { loadMedia } from "@/lib/pptx";
import { Material } from "@/models/Material";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
};

/** Gambar di dalam slide PPTX materi (`?f=<file>&p=ppt/media/…`), untuk penampil slide di halaman Dokumen. */
export const GET = withAuth<{ id: string }>(async (req, session, { id }) => {
  const url = new URL(req.url);
  const m = await Material.collection.findOne(
    { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) },
    { projection: { filePath: 1, files: 1 } },
  );
  const files = (m?.files ?? []) as { path?: string }[];
  const n = Number(url.searchParams.get("f") ?? 0);
  const file = files.length ? files[Number.isInteger(n) ? n : -1]?.path : (m?.filePath as string | undefined);
  const media = url.searchParams.get("p") ?? "";
  if (!file || path.extname(file).toLowerCase() !== ".pptx") return jsonError("File tidak ditemukan", 404);
  const data = await loadMedia(file, media).catch(() => null);
  if (!data) return jsonError("Gambar tidak ditemukan", 404);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": TYPES[path.extname(media).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      // SVG dari file unggahan tidak boleh menjalankan skrip
      "Content-Security-Policy": "sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
