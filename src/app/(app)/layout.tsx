import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/auth";
import { track } from "@/lib/track";
import { isAdmin } from "@/lib/admin";
import { UsageTracker } from "@/components/UsageTracker";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user.onboarded) redirect("/onboarding");
  track(user._id, "kunjungan");

  return (
    <AppShell user={user}>
      {children}
      {/* Waktu belajar untuk analisa /admin; akun admin & uji tidak diukur (data bersih) */}
      {!isAdmin(user.email) && !user.internal && <UsageTracker />}
    </AppShell>
  );
}
