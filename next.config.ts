import type { NextConfig } from "next";

// Header keamanan dasar untuk semua halaman & API.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Aplikasi tidak boleh dimuat di dalam iframe situs lain (mencegah clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // CSP lengkap (berbasis nonce) dibuat per permintaan di src/proxy.ts; file statis & API tidak membutuhkannya.
  // Kamera, lokasi & mikrofon tidak dipakai.
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
  // HSTS hanya di produksi (butuh HTTPS).
  ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  // Izinkan akses dev server dari perangkat lain di LAN (mis. http://192.168.1.6:3000).
  // Hanya berlaku di development; tulis hostname tanpa http:// dan tanpa port.
  allowedDevOrigins: ["192.168.1.6", "192.168.1.*", "192.168.*.*"],
  // Sembunyikan badge "N" dev tools yang menutupi sidebar.
  devIndicators: false,
  poweredByHeader: false,
  // Library parsing dokumen & mongoose dijalankan apa adanya di Node (tidak di-bundle).
  serverExternalPackages: ["pdf-parse", "officeparser", "mammoth", "mongoose"],
  experimental: {
    serverActions: { bodySizeLimit: "110mb" },
    // Batas buffer body saat proxy dipakai; disamakan dengan batas upload (5 file × 100 MB, lihat src/lib/limits.ts)
    // supaya body tidak pernah terpotong bila suatu saat rute API ikut di-match proxy.
    proxyClientMaxBodySize: "510mb",
    // Data belajar sering berubah; batasi umur halaman yang diprefetch (minimum 30 detik).
    staleTimes: { static: 30 },
  },
  async headers() {
    // /api/files mengatur header sendiri: PDF materi boleh tampil di iframe halaman Dokumen (hanya dari situs ini).
    return [{ source: "/:path((?!api/files/).*)", headers: securityHeaders }];
  },
};

export default nextConfig;
