import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import "katex/dist/katex.min.css"; // rumus LaTeX di catatan, chat, dan prediksi
import "./globals.css";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, siteUrl } from "@/lib/site";

// Poppins untuk teks, Quicksand (bulat) untuk judul, mirip pelajarin.ai.
// File font disimpan di ./fonts (lihat README di sana) supaya build tidak mengambil dari Google Fonts:
// Google sesekali mengembalikan URL tanpa ekstensi yang membuat Turbopack gagal (next.js#99114).
const poppins = localFont({
  src: [
    { path: "./fonts/poppins-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});
const quicksand = localFont({
  src: [{ path: "./fonts/quicksand-variable.woff2", weight: "300 700", style: "normal" }],
  variable: "--font-quicksand",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  applicationName: SITE_NAME,
  openGraph: { type: "website", siteName: SITE_NAME, locale: "id_ID" },
  description: SITE_DESCRIPTION,
  // Google boleh menampilkan cuplikan penuh & gambar pratinjau besar. Halaman tertutup (admin, /b, diblokir)
  // menimpanya dengan noindex di metadata masing-masing.
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  // Satu SVG yang warnanya ikut tema browser/OS lewat prefers-color-scheme, bukan tombol tema aplikasi.
  icons: { icon: { url: "/favicon.svg?v=12", type: "image/svg+xml" } },
  // Verifikasi domain untuk halaman Bisnis (meta-tag statis di <head>, bukan disisipkan lewat JS).
  other: { "facebook-domain-verification": "3tr5a89t6avsue25e4rgwpvibzxv4s" },
};

// Sengaja TANPA viewportFit "cover" dan tanpa env(safe-area-inset-*): Safari HP melaporkan tinggi bilah
// bawah browser setelah halaman dimuat, sehingga timer dan bagian bawah laci melompat naik.
// Warna bilah browser HP = warna latar (--paper) tiap tema; skrip di bawah menyamakannya bila tema dipilih manual.
// Nilai hex ini harus sama dengan --paper di globals.css (meta tag tidak bisa membaca variabel CSS).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#101219" },
  ],
};

// Pasang pengaturan tampilan (src/lib/display.ts) sebelum halaman tampil agar tidak berkedip.
// HANYA halaman depan (/) yang selalu terang (ilustrasinya digambar untuk latar putih; versi gelap dinilai pemilik
// "jelek"): data-theme-lock="light" mengalahkan pilihan tema. Saat dimuat kuncinya dipasang di sini, saat pindah halaman
// tanpa muat ulang oleh LightOnly (src/components/landing/LightOnly.tsx). Jangan mengunci halaman lain: Masuk & Daftar
// sempat ikut dikunci lalu ditolak pemilik ("kenapa tidak ikut tema otomatis", "krisis identitas produk").
const themeScript = `
try {
  var root = document.documentElement;
  var darkOS = matchMedia("(prefers-color-scheme: dark)");
  var pref = function (k, d) {
    try { return localStorage.getItem(k) || d; } catch (e) { return d; }
  };
  if (location.pathname === "/") root.dataset.themeLock = "light";
  var syncThemeColor = function () {
    var color = root.dataset.theme === "dark" ? "#101219" : "#f7f7f8";
    document.head.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      if (m.getAttribute("content") !== color) m.setAttribute("content", color);
    });
  };
  window.__mhsApplyDisplay = function () {
    var theme = root.dataset.themeLock || pref("theme", "system");
    root.dataset.theme = theme === "light" || theme === "dark" ? theme : darkOS.matches ? "dark" : "light";
    root.dataset.text = pref("mhs_text", "md");
    root.dataset.width = pref("mhs_width", "nyaman");
    root.dataset.motion = pref("mhs_motion", "auto");
    syncThemeColor();
  };
  window.__mhsApplyDisplay();
  root.dataset.sidebar = pref("sidebar", "pinned");
  darkOS.addEventListener("change", window.__mhsApplyDisplay);
  new MutationObserver(syncThemeColor).observe(document.head, { childList: true });
} catch (e) {}

// Ikon tab ikut tema browser/OS (bukan tombol tema aplikasi) dan langsung berganti saat tema Chrome diubah.
try {
  var scheme = matchMedia("(prefers-color-scheme: dark)");
  function syncFavicon() {
    var href = scheme.matches ? "/logo-mark-dark.svg?v=12" : "/logo-mark-light.svg?v=12";
    var links = document.head.querySelectorAll('link[rel~="icon"]');
    if (!links.length) {
      var link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/svg+xml";
      document.head.appendChild(link);
      links = [link];
    }
    links.forEach(function (l) {
      if (l.getAttribute("href") !== href) l.setAttribute("href", href);
    });
  }
  syncFavicon();
  scheme.addEventListener("change", syncFavicon);
  // Next.js bisa menambah/mengganti <link rel="icon"> saat navigasi; samakan lagi.
  new MutationObserver(syncFavicon).observe(document.head, { childList: true });
} catch (e) {}
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Nonce CSP dari src/proxy.ts; memakai headers() membuat semua halaman dirender dinamis (syarat nonce).
  const nonce = (await headers()).get("x-nonce");
  return (
    <html lang="id" className={`${poppins.variable} ${quicksand.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script nonce={nonce ?? undefined} dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans" suppressHydrationWarning>{children}</body>
    </html>
  );
}
