import "server-only";
import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { apiSession, type Session } from "./auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type Ctx<P> = { params: Promise<P> };

/** Bungkus route handler: wajib login, validasi `id` param, dan tangkap error. */
export function withAuth<P extends Record<string, string> = Record<string, string>>(
  handler: (req: Request, session: Session, params: P) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    const session = await apiSession();
    if (!session) return jsonError("Silakan masuk terlebih dahulu", 401);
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
