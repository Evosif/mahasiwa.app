import { NextResponse } from "next/server";
import { BACKS, OAUTH_COOKIE, OAUTH_MAX_AGE, OAUTH_OPTIONS, backLocation, beginGoogle, googleEnabled, safeNext } from "@/lib/google-auth";
import { appOrigin } from "@/lib/password-reset";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * Mulai "Masuk dengan Google": `?from=/login|/register|/onboarding&next=/tujuan`. Mengarahkan ke Google; hasilnya
 * kembali ke /api/auth/google/callback. Galat dikembalikan ke halaman asal lewat `?error=` (src/lib/google-errors.ts).
 */
export async function GET(req: Request) {
  const origin = appOrigin(req);
  const params = new URL(req.url).searchParams;
  const back = BACKS.find((b) => b === params.get("from")) ?? "/login";
  const next = safeNext(params.get("next"));
  const fail = (code: string) => NextResponse.redirect(new URL(backLocation(back, next, code), origin));

  if (!googleEnabled()) return fail("google_gagal");
  if (!rateLimit(`google:${clientIp(req)}`, 60, 15 * 60_000)) return fail("google_batas");
  const { url, cookie } = await beginGoogle(`${origin}/api/auth/google/callback`, next, back);
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, cookie, { ...OAUTH_OPTIONS, maxAge: OAUTH_MAX_AGE });
  return res;
}
