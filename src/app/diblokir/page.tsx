import { redirect } from "next/navigation";
import { Ban } from "lucide-react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { banActive, banUntilLabel } from "@/lib/moderation";
import { Logo } from "@/components/Logo";
import { User } from "@/models/User";
import { LogoutButton } from "./LogoutButton";

export const metadata = { title: "Akun diblokir", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Tujuan requireUser bila akun diblokir admin: alasan, lama blokir, dan tombol keluar. */
export default async function BannedPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();
  const user = await User.findById(session.userId).select("name bannedAt bannedUntil banReason").lean();
  if (!user || !banActive(user)) redirect("/dashboard");

  return (
    <main className="app-glow grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex justify-center">
          <Logo href="/" />
        </div>
        <div className="rounded-3xl border-2 border-line bg-card p-6 sm:p-8">
          <span className="grid size-11 place-items-center rounded-full bg-danger-soft text-danger">
            <Ban className="size-5" strokeWidth={1.8} />
          </span>
          <h1 className="mt-4 text-[22px] font-bold leading-tight">Akunmu diblokir</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Akun <b className="text-ink">{user.name}</b> tidak bisa dipakai {banUntilLabel(user)}.
          </p>
          {user.banReason && (
            <div className="mt-4 rounded-2xl bg-raised/70 px-4 py-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted">Alasan</p>
              <p className="mt-1 leading-relaxed [overflow-wrap:anywhere]">{user.banReason}</p>
            </div>
          )}
          <p className="mt-4 text-sm leading-relaxed text-muted">Kalau menurutmu ini keliru, hubungi pengelola mahasiswa.app.</p>
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}
