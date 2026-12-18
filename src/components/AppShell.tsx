import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { FocusTimer } from "@/components/FocusTimer";
import { isAdmin } from "@/lib/admin";
import { liveStreak } from "@/lib/xp";
import { todayWIB } from "@/lib/date";

/** Kerangka halaman setelah login: bar atas (desktop), sidebar, area isi, timer fokus, dan wadah popup. Dipakai layout (app) & /admin. */
export function AppShell({
  user,
  adminCounts,
  children,
}: {
  user: {
    _id: unknown;
    name: string;
    email: string;
    avatarAt?: number | null;
    streak: number;
    lastActiveDate?: string | null;
    preferences?: { dailyMinutes?: number | null } | null;
  };
  adminCounts?: Record<string, number>;
  children: React.ReactNode;
}) {
  const streak = liveStreak(user);
  const streakActive = user.lastActiveDate === todayWIB();
  const admin = isAdmin(user.email);
  return (
    <div className="app-glow min-h-dvh">
      <TopBar streak={streak} streakActive={streakActive} admin={admin} user={{ id: String(user._id), name: user.name, avatarAt: user.avatarAt }} />
      <Sidebar streak={streak} streakActive={streakActive} admin={admin} adminCounts={adminCounts} />
      <main className="app-main min-w-0 overflow-x-clip transition-[padding] duration-200 lg:pl-[240px] lg:pt-16">
        <div className="mx-auto max-w-[1180px] px-4 pb-24 pt-2 sm:px-8 lg:px-12 lg:pb-10 lg:pt-8">{children}</div>
      </main>
      <FocusTimer dailyMinutes={user.preferences?.dailyMinutes} />
      <div id="app-overlays" />
    </div>
  );
}
