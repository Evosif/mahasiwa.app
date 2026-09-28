import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { authSecret } from "@/lib/secret";

const PUBLIC = ["/", "/login", "/register", "/manifest.webmanifest", "/apple-icon"];
// Catatan yang dibagikan lewat tautan (/b/[token]) bisa dibaca tanpa akun
const isPublic = (path: string) => PUBLIC.includes(path) || path.startsWith("/b/");

// Pengecekan optimis: arahkan ke /login bila belum punya sesi valid.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("mhs_session")?.value;
  const secret = authSecret(); // di luar try: AUTH_SECRET kosong di produksi harus gagal jelas
  let valid = false;
  if (token) {
    try {
      await jwtVerify(token, secret);
      valid = true;
    } catch {}
  }
  if (!valid && !isPublic(pathname)) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (valid && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\.(?:png|svg|jpg|ico)$).*)"],
};
