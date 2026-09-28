import path from "node:path";
import { readFile } from "node:fs/promises";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { readFileToken } from "@/lib/office-viewer";
import { Material } from "@/models/Material";

const TYPES: Record<string, string> = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const notFound = () => new Response("Tidak ditemukan", { status: 404 });

/**
 * File DOCX/PPTX untuk penampil Microsoft Office di halaman Dokumen (lihat src/lib/office-viewer.ts).
 * Tanpa login karena diambil server Microsoft; aksesnya dijaga token bertanda tangan yang berjangka.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; name: string }> }) {
  const ref = readFileToken((await params).token);
  if (!ref) return notFound();
  await connectDB();
  const m = await Material.collection.findOne({ _id: new Types.ObjectId(ref.id) }, { projection: { filePath: 1, fileName: 1, files: 1 } });
  const files = (m?.files ?? []) as { name?: string; path?: string }[];
  const file = files.length ? files[ref.index] : ref.index === 0 ? { name: m?.fileName, path: m?.filePath } : null;
  const type = file?.path ? TYPES[path.extname(file.path).toLowerCase()] : undefined;
  if (!file?.path || !type) return notFound();
  const data = await readFile(file.path).catch(() => null);
  if (!data) return notFound();
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name ?? `materi${path.extname(file.path)}`)}`,
      "Content-Security-Policy": "sandbox",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
