import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { authSecret, SESSION_COOKIE } from "@/lib/secret";

// /onboarding terbuka untuk tamu (kenalan dulu, akun dibuat di layar terakhir); mode ubah (?edit=1) dijaga di halamannya
const PUBLIC = ["/", "/login", "/register", "/onboarding", "/lupa-sandi", "/reset-sandi", "/privasi", "/ketentuan", "/bantuan", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/manifest.webmanifest", "/apple-icon"];
// Catatan yang dibagikan lewat tautan (/b/[token]) dan artikel Pusat Bantuan bisa dibaca tanpa akun
const isPublic = (path: string) => PUBLIC.includes(path) || path.startsWith("/b/") || path.startsWith("/bantuan/");

// Pengecekan optimis: arahkan ke /login bila belum punya sesi valid.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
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
