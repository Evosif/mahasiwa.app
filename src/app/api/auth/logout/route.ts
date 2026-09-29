import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/secret";

export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true });
}

/** Dipakai requireUser saat sesi dicabut admin ("paksa keluar") atau akunnya hilang: hapus cookie lalu ke /login. */
export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/login", req.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
