import Link from "next/link";
import { Logo } from "./Logo";

/** Kerangka sederhana halaman akun di luar aplikasi (lupa/reset kata sandi): logo + satu kolom di tengah. */
export function AuthCard({ title, desc, children }: { title: string; desc?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-card px-6 py-8 sm:px-12">
      <Logo />
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
        <h1 className="text-3xl font-bold">{title}</h1>
        {desc && <div className="mt-2 text-muted">{desc}</div>}
        <div className="mt-8">{children}</div>
        <p className="mt-8 text-center text-sm text-muted">
          Ingat kata sandimu?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
