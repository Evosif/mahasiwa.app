import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { GoogleAuthError, OAUTH_COOKIE, OAUTH_OPTIONS, backLocation, exchangeCode, googleEnabled, readPending, signInWithGoogle } from "@/lib/google-auth";
import { appOrigin } from "@/lib/password-reset";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * Tujuan Google sesudah pengguna memilih akun: periksa state, tukar kode, lalu buat sesi yang sama dengan login email.
 * Akun baru → /onboarding (kenalan), akun lama → tujuan awal atau /dashboard.
 */
export async function GET(req: Request) {
  const origin = appOrigin(req);
  const params = new URL(req.url).searchParams;
  const store = await cookies();
  const pending = await readPending(store.get(OAUTH_COOKIE)?.value);
  store.set(OAUTH_COOKIE, "", { ...OAUTH_OPTIONS, maxAge: 0 }); // sekali pakai
  const back = pending?.back ?? "/login";
  const next = pending?.next ?? null;
  const fail = (code: string) => NextResponse.redirect(new URL(backLocation(back, next, code), origin));

  if (!googleEnabled() || !rateLimit(`google-cb:${clientIp(req)}`, 60, 15 * 60_000)) return fail("google_gagal");
  if (params.get("error")) return fail(params.get("error") === "access_denied" ? "google_batal" : "google_gagal");
  const code = params.get("code");
  if (!pending || !code || params.get("state") !== pending.state) return fail("google_gagal"); // cookie hilang/kedaluwarsa atau state tak cocok

  try {
    const profile = await exchangeCode(code, pending, `${origin}/api/auth/google/callback`);
    await connectDB();
    const result = await signInWithGoogle(profile);
    if (result.status === "banned") return fail("diblokir");
    await createSession({ userId: result.id, name: result.name });
    const onboarding = result.created || !result.onboarded;
    const to = onboarding ? `/onboarding${next ? `?next=${encodeURIComponent(next)}` : ""}` : (next ?? "/dashboard");
    return NextResponse.redirect(new URL(to, origin));
  } catch (err) {
    if (err instanceof GoogleAuthError) return fail(err.code);
    console.error("Masuk dengan Google gagal", err);
    return fail("google_gagal");
  }
}
