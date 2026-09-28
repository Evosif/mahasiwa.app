import { BookA, FileText, Flame, FolderOpen, LayoutGrid, Swords, Target, Trophy, UserRound } from "lucide-react";
import { BabIcon, ChatIcon, DokumenIcon, FlashcardsIcon, KuisIcon, MindMapIcon } from "@/components/NoteIcons";

export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, fill: true },
  { href: "/ujian", label: "Ujian", icon: Target },
  { href: "/mata-kuliah", label: "Mata Kuliah", icon: FolderOpen },
  { href: "/streak", label: "Streak", icon: Flame, fill: true },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/duel", label: "Duel", icon: Swords },
  { href: "/profil", label: "Profil", icon: UserRound, fill: true },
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

/** Menu "Catatan" saat membuka satu materi (sidebar + baris chip di HP/tablet). Ikon meniru pelajarin.ai. */
export const MATERIAL_NAV = [
  { slug: "", label: "Bab", icon: BabIcon },
  // Tiap latihan langsung di menu (hub "Latihan" dianggap terlalu banyak langkah, 2026-09-27)
  { slug: "flashcard", label: "Flashcards", icon: FlashcardsIcon },
  { slug: "kuis", label: "Kuis", icon: KuisIcon },
  { slug: "prediksi", label: "Soal Ujian", icon: Target },
  { slug: "ringkasan", label: "Ringkasan Kilat", icon: FileText },
  { slug: "tutor", label: "Chat", icon: ChatIcon },
  { slug: "mindmap", label: "Mind Map", icon: MindMapIcon },
  { slug: "istilah", label: "Istilah", icon: BookA },
  { slug: "dokumen", label: "Dokumen", icon: DokumenIcon },
] as const;

/** `/materi/<id>/<bagian>` → id materi + bagian aktif ("" untuk daftar/baca bab). */
export function materialRoute(pathname: string) {
  const m = /^\/materi\/([a-f0-9]{24})(?:\/([^/]+))?/i.exec(pathname);
  if (!m) return null;
  return { id: m[1], section: !m[2] || m[2] === "bab" ? "" : m[2] };
}
