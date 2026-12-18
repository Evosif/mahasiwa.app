import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { authSecret, SESSION_COOKIE } from "@/lib/secret";
import { safeNext } from "@/lib/safe-next";

// /onboarding terbuka untuk tamu (kenalan dulu, akun dibuat di layar terakhir); mode ubah (?edit=1) dijaga di halamannya
const PUBLIC = ["/", "/login", "/register", "/onboarding", "/lupa-sandi", "/reset-sandi", "/privasi", "/ketentuan", "/bantuan", "/belajar", "/tentang", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/manifest.webmanifest", "/apple-icon"];
// Catatan yang dibagikan lewat tautan (/b/[token]) dan artikel Pusat Bantuan bisa dibaca tanpa akun.
// File key IndexNow (public/indexnow-<key>.txt) juga publik — crawler harus bisa mengambilnya tanpa akun
// untuk memverifikasi pemilik situs saat URL dikirim ke api.indexnow.org (Bing/Yandex; lihat README Publish).
const isPublic = (path: string) => PUBLIC.includes(path) || path.startsWith("/b/") || path.startsWith("/bantuan/") || path.startsWith("/belajar/") || path.startsWith("/indexnow-");

// --- Content Security Policy berbasis nonce (lihat docs Next: guides/content-security-policy) ---
// Nonce baru tiap permintaan; Next otomatis memasangnya pada semua skrip miliknya, skrip lain diblokir browser.
// Memakai nonce membuat semua halaman dirender dinamis (halaman statis tidak punya nonce) — sesuai arsitektur
// deploy satu instance tanpa CDN. `style-src` tetap 'unsafe-inline': atribut style React tidak bisa bernonce.
const isDev = process.env.NODE_ENV === "development";
function csp(nonce: string) {
  return [
    "default-src 'self'",
    // 'strict-dynamic': skrip yang dimuat oleh skrip tepercaya (navigasi klien Next) ikut dipercaya.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Ikon kampus (favicon Google; dialihkan ke gstatic.com saat diambil) & thumbnail video YouTube
    // dimuat sebagai <img> biasa dari luar. CSP memeriksa tiap lompatan redirect, jadi host tujuannya juga perlu izin.
    "img-src 'self' data: blob: https://www.google.com https://*.gstatic.com https://i.ytimg.com",
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    // Iframe materi: video YouTube (tanpa cookie) dan penampil dokumen Office di halaman Dokumen.
    "frame-src 'self' https://www.youtube-nocookie.com https://view.officeapps.live.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

// Pengecekan optimis: arahkan ke /login bila belum punya sesi valid.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Nonce CSP dibuat sebelum render; header permintaan (x-nonce + CSP) dibaca Next saat merender skripnya.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = csp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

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
    // Sudah masuk: langsung ke tujuan `next` (hanya jalur internal, bukan //domain-lain), selain itu Dashboard
    return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next")) ?? "/dashboard", req.url));
  }
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", policy);
  return res;
}

export const config = {
  // Prefetch (payload RSC, tanpa skrip) tidak perlu nonce, jadi dilewati.
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|ico)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
