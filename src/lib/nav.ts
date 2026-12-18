import {
  Activity, ChartPie, Clock, Database, FileText, Flag, LayoutDashboard, Puzzle, ScrollText, TrendingDown, TrendingUp, UserPlus, Users,
} from "lucide-react";

// Urutan: belajar (Dashboard → Mata Kuliah → Ujian), progres (Leaderboard → Streak), akun (Profil).
// Ikonnya ikon flat berwarna, dipetakan per href di Sidebar.tsx (FLAT).
export const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/mata-kuliah", label: "Mata Kuliah" },
  { href: "/ujian", label: "Ujian" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/streak", label: "Streak" },
  { href: "/profil", label: "Profil" },
] as const;

/** Halaman di luar menu tetap menyorot menu induknya. */
const PARENT: Record<string, string> = {
  "/materi": "/dashboard",
  "/kuis": "/dashboard",
  "/flashcard": "/dashboard",
};

export function activeHref(pathname: string) {
  const hit = NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));
  if (hit) return hit.href;
  const parent = Object.entries(PARENT).find(([p]) => pathname === p || pathname.startsWith(p + "/"));
  return parent?.[1] ?? null;
}

/** Menu "Materi" saat membuka satu materi (sidebar desktop, laci ☰ di HP/tablet). Ikon flat per slug ada di Sidebar.tsx. */
export const MATERIAL_NAV = [
  // Urutan mengikuti alur belajar (2026-09-28): pahami materi dulu, lalu latihan dari yang ringan sampai siap ujian;
  // Dokumen (pratinjau file yang diunggah) selalu terakhir
  { slug: "", label: "Bab" },
  { slug: "mindmap", label: "Mind Map" },
  { slug: "istilah", label: "Istilah" },
  { slug: "tutor", label: "Chat" },
  // Tiap latihan langsung di menu (hub "Latihan" dianggap terlalu banyak langkah, 2026-09-27)
  { slug: "flashcard", label: "Flashcards" },
  { slug: "kuis", label: "Kuis" },
  { slug: "prediksi", label: "Soal Ujian" },
  { slug: "ringkasan", label: "Ringkasan Kilat" },
  { slug: "dokumen", label: "Dokumen" },
] as const;

/** `/materi/<id>/<bagian>` → id materi + bagian aktif ("" untuk daftar/baca bab). */
export function materialRoute(pathname: string) {
  const m = /^\/materi\/([a-f0-9]{24})(?:\/([^/]+))?/i.exec(pathname);
  if (!m) return null;
  return { id: m[1], section: !m[2] || m[2] === "bab" ? "" : m[2] };
}

/**
 * Menu area admin (/admin/*): sidebar berganti jadi menu ini, dikelompokkan supaya tiap halaman punya satu tugas
 * (pemilik mengeluh dasbor satu halaman bertab "bingung, kacau, cape", 2026-09-28).
 */
export const ADMIN_NAV = [
  {
    title: "Analisa",
    items: [
      { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
      { href: "/admin/pertumbuhan", label: "Pertumbuhan", icon: TrendingUp },
      { href: "/admin/onboarding", label: "Kenalan Tamu", icon: UserPlus },
      { href: "/admin/keterlibatan", label: "Keterlibatan", icon: Clock },
      { href: "/admin/risiko", label: "Risiko Berhenti", icon: TrendingDown },
      { href: "/admin/aktivitas", label: "Aktivitas", icon: Activity },
      { href: "/admin/fitur", label: "Pemakaian Fitur", icon: Puzzle },
      { href: "/admin/demografi", label: "Demografi", icon: ChartPie },
    ],
  },
  {
    title: "Kelola",
    items: [
      { href: "/admin/pengguna", label: "Pengguna", icon: Users },
      { href: "/admin/laporan", label: "Laporan", icon: Flag },
      { href: "/admin/konten", label: "Konten & AI", icon: FileText },
    ],
  },
  {
    title: "Sistem",
    items: [
      { href: "/admin/data", label: "Kualitas Data", icon: Database },
      { href: "/admin/log", label: "Log Admin", icon: ScrollText },
    ],
  },
] as const;

export const isAdminPath = (pathname: string) => pathname === "/admin" || pathname.startsWith("/admin/");

/** Menu admin yang disorot: "/admin" hanya untuk Ringkasan, sisanya berdasarkan awalan. */
export function adminActiveHref(pathname: string) {
  const all = ADMIN_NAV.flatMap((g) => g.items.map((i) => i.href as string));
  return all.filter((h) => (h === "/admin" ? pathname === h : pathname === h || pathname.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0] ?? null;
}
