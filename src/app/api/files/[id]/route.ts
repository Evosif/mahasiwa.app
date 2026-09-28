import path from "node:path";
import { readFile } from "node:fs/promises";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { Material } from "@/models/Material";

// Tipe ditentukan dari ekstensi yang sudah divalidasi saat upload, bukan dari `file.type` kiriman browser
// (yang bisa dipalsukan, misalnya .txt dikirim sebagai text/html).
const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
  ".flac": "audio/flac",
};

/** File asli materi; `?f=<n>` memilih file ke-n (mulai 0) bila materi terdiri dari beberapa file. */
export const GET = withAuth<{ id: string }>(async (req, session, { id }) => {
  const m = await Material.collection.findOne(
    { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) },
    { projection: { filePath: 1, fileName: 1, files: 1 } },
  );
  const files = (m?.files ?? []) as { name?: string; path?: string }[];
  const n = Number(new URL(req.url).searchParams.get("f") ?? 0);
  const file = files.length ? files[Number.isInteger(n) ? n : -1] : { name: m?.fileName, path: m?.filePath };
  if (!file?.path) return jsonError("File tidak ditemukan", 404);
  const data = await readFile(file.path).catch(() => null);
  if (!data) return jsonError("File asli sudah tidak tersedia di server. Isi materi tetap tersimpan; upload ulang bila butuh file aslinya.", 404);
  const type = TYPES[path.extname(file.path).toLowerCase()] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name ?? "materi")}`,
      // File unggahan tidak boleh menjalankan skrip walau dibuka langsung di browser.
      // (PDF dikecualikan: penampil PDF Chrome tidak mau tampil di halaman ber-sandbox.)
      // Boleh di-iframe hanya oleh halaman mahasiswa.app sendiri (halaman Dokumen materi).
      "Content-Security-Policy": type === "application/pdf" ? "frame-ancestors 'self'" : "sandbox; frame-ancestors 'self'",
      "X-Frame-Options": "SAMEORIGIN",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "private, no-store",
    },
  });
});
