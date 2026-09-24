import { Flame, FolderOpen, Languages, LayoutGrid, Target, Trophy, UserRound } from "lucide-react";

export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, fill: true },
  { href: "/ujian", label: "Ujian", icon: Target },
  { href: "/mata-kuliah", label: "Mata Kuliah", icon: FolderOpen },
  { href: "/english", label: "English Lab", icon: Languages },
  { href: "/streak", label: "Streak", icon: Flame, fill: true },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/profil", label: "Profil", icon: UserRound, fill: true },
] as const;

/** Halaman di luar menu tetap menyorot menu induknya. */
const PARENT: Record<string, string> = {
  "/materi": "/dashboard",
  "/presentasi": "/dashboard",
  "/tugas": "/dashboard",
  "/alat": "/dashboard",
  "/kuis": "/ujian",
  "/flashcard": "/ujian",
  "/speaking": "/english",
  "/vocab": "/english",
  "/writing": "/english",
  "/modul-ajar": "/english",
};

export function activeHref(pathname: string) {
  const hit = NAV.find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));
  if (hit) return hit.href;
  const parent = Object.entries(PARENT).find(([p]) => pathname === p || pathname.startsWith(p + "/"));
  return parent?.[1] ?? null;
}
