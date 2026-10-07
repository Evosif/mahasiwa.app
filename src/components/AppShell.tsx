import { Sidebar } from "@/components/Sidebar";
import { FocusTimer } from "@/components/FocusTimer";
import { isAdmin } from "@/lib/admin";
import { liveStreak } from "@/lib/xp";
import { todayWIB } from "@/lib/date";

/** Kerangka halaman setelah login: sidebar, area isi, timer fokus, dan wadah popup. Dipakai layout (app) & /admin. */
export function AppShell({
  user,
  adminCounts,
  children,
}: {
  user: { email: string; streak: number; lastActiveDate?: string | null; preferences?: { dailyMinutes?: number | null } | null };
  adminCounts?: Record<string, number>;
  children: React.ReactNode;
}) {
  return (
    <div className="app-glow min-h-dvh">
      <Sidebar streak={liveStreak(user)} streakActive={user.lastActiveDate === todayWIB()} admin={isAdmin(user.email)} adminCounts={adminCounts} />
      <main className="app-main min-w-0 overflow-x-clip transition-[padding] duration-200 lg:pl-[240px]">
        <div className="mx-auto max-w-[1180px] px-4 pb-24 pt-2 sm:px-8 lg:px-12 lg:pb-10 lg:pt-8">{children}</div>
      </main>
      <FocusTimer dailyMinutes={user.preferences?.dailyMinutes} />
      <div id="app-overlays" />
    </div>
  );
}
