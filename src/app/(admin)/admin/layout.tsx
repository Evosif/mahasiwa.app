import { AppShell } from "@/components/AppShell";
import { adminCounts, clearExpiredBans, requireAdmin } from "@/lib/admin";

export const metadata = { robots: { index: false, follow: false } };

/**
 * /admin sengaja di luar grup (app): pengecekan admin di layout ini membuat selain admin mendapat 404 bawaan
 * (app/not-found.tsx, persis seperti alamat acak), bukan 404 di dalam kerangka aplikasi yang ber-sidebar.
 * Di area ini sidebar berganti jadi menu admin (ADMIN_NAV di src/lib/nav.ts).
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [counts] = await Promise.all([adminCounts(), clearExpiredBans()]);
  return (
    <AppShell user={user} adminCounts={counts}>
      <div className="page-enter">{children}</div>
    </AppShell>
  );
}
