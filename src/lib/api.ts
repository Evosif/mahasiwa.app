import "server-only";
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { apiSession, type Session } from "./auth";
import { rateLimit } from "./rate-limit";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type Ctx<P> = { params: Promise<P> };

// Rute yang memanggil AI/OCR (POST) dibatasi lebih ketat supaya kuota API tidak habis oleh spam.
// `/api/duels` persis = membuat duel (soal dari AI); jawab/ambil soal duel tidak termasuk.
const AI_ROUTE = /^\/api\/((chat|exam-predictions|materials)(\/|$)|duels$)/;

function limited(req: Request, userId: string) {
  if (req.method === "GET") return null;
  if (!rateLimit(`req:${userId}`, 120, 60_000)) return jsonError("Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.", 429);
  if (req.method === "POST" && AI_ROUTE.test(new URL(req.url).pathname)) {
    if (!rateLimit(`ai-min:${userId}`, 12, 60_000)) return jsonError("Terlalu cepat. Tunggu sekitar satu menit lalu coba lagi.", 429);
    if (!rateLimit(`ai-day:${userId}`, 300, 24 * 3600_000)) return jsonError("Batas pemakaian AI hari ini sudah tercapai. Coba lagi besok.", 429);
  }
  return null;
}

/** Bungkus route handler: wajib login, validasi `id` param, dan tangkap error. */
export function withAuth<P extends Record<string, string> = Record<string, string>>(
  handler: (req: Request, session: Session, params: P) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    const session = await apiSession();
    if (!session) return jsonError("Silakan masuk terlebih dahulu", 401);
    const blocked = limited(req, session.userId);
    if (blocked) return blocked;
    const params = ctx?.params ? await ctx.params : ({} as P);
    if (params.id !== undefined && !isValidObjectId(params.id)) return jsonError("ID tidak valid", 404);
    try {
      return await handler(req, session, params);
    } catch (err) {
      console.error(err);
      return jsonError(err instanceof Error ? err.message : "Terjadi kesalahan", 500);
    }
  };
}
