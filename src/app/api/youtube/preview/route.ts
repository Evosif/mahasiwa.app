import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";

/**
 * Judul & nama channel video untuk pratinjau tautan di popup "Materi Baru" (sebelum diunggah, transkrip belum
 * diambil). Memakai oEmbed publik YouTube, tanpa kunci API; balas galat bila videonya pribadi/dihapus.
 */
export const GET = withAuth(async (req) => {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{11}$/.test(id)) return jsonError("Tautan tidak dikenali");
  const res = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`,
    { signal: AbortSignal.timeout(5000) },
  ).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => null) : null;
  if (typeof data?.title !== "string") return jsonError("Video tidak ditemukan. Pastikan tautannya bisa dibuka publik.", 404);
  return NextResponse.json({
    title: data.title.slice(0, 150),
    channel: typeof data.author_name === "string" ? data.author_name.slice(0, 100) : "",
  });
});
