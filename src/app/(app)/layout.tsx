import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { FocusTimer } from "@/components/FocusTimer";
import { requireUser } from "@/lib/auth";
import { liveStreak, todayWIB } from "@/lib/xp";
import { track } from "@/lib/track";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.onboarded) redirect("/onboarding");
  track(user._id, "kunjungan");

  return (
    <div className="app-glow min-h-dvh">
      <Sidebar streak={liveStreak(user)} streakActive={user.lastActiveDate === todayWIB()} />
      <main className="app-main min-w-0 overflow-x-clip transition-[padding] duration-200 lg:pl-[240px]">
        <div className="mx-auto max-w-[1180px] px-4 pb-24 pt-2 sm:px-8 lg:px-12 lg:pb-10 lg:pt-8">{children}</div>
      </main>
      <FocusTimer />
      <div id="app-overlays" />
    </div>
  );
}
