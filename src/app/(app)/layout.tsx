import { redirect } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { FocusTimer } from "@/components/FocusTimer";
import { requireUser } from "@/lib/auth";
import { liveStreak } from "@/lib/xp";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.onboarded) redirect("/onboarding");

  return (
    <div className="app-glow min-h-screen">
      <Sidebar streak={liveStreak(user)} />
      <main className="app-main min-w-0 overflow-x-clip transition-[padding] duration-200 lg:pl-[240px]">
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-2 sm:px-8 lg:px-12 lg:py-10">{children}</div>
      </main>
      <FocusTimer />
    </div>
  );
}
