"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ErrorText, Input, Label } from "./ui";
import { Logo } from "./Logo";
import { GoogleButton, OrDivider } from "./GoogleButton";
import { api } from "@/lib/fetcher";
import { googleErrorMessage } from "@/lib/google-errors";
import { applyDraft } from "@/lib/onboarding-draft";

/**
 * Halaman Masuk & Daftar. Ikut tema pengguna (terang/gelap) seperti halaman lain; hanya landing yang selalu terang.
 * - HP & tablet: tampilan lama, JANGAN diubah (pemilik: "untuk mobile itu tidak perlu diubah"): logo, lalu satu kolom
 *   form rata kiri.
 * - Desktop (lg): logo di tempat yang sama dengan header landing, form di tengah halaman, judul di tengah dengan satu
 *   kata oranye. TANPA ilustrasi/maskot di kedua halaman: enam versi ilustrasi Masuk ditolak pemilik lalu dihapus,
 *   ilustrasi Daftar ikut dihapus supaya keduanya sama. Jangan dipasang lagi tanpa diminta.
 * Kolom isian & tombol = komponen standar aplikasi (Input, Button), supaya tampilannya satu bahasa dengan aplikasi.
 * `google` = "Masuk dengan Google" sudah dikonfigurasi di server (GOOGLE_CLIENT_ID/SECRET).
 */
export function AuthForm({ mode, google = false }: { mode: "login" | "register"; google?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const googleError = googleErrorMessage(params.get("error")); // galat dari perjalanan ke Google (?error=)
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";
  const rawNext = params.get("next");
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    // Email belum diverifikasi saat daftar, jadi salah ketik kata sandi = akun terkunci; minta diketik dua kali
    if (isRegister && password !== form.get("confirm")) return setError("Ulangi kata sandi dengan sama persis.");
    setError("");
    setLoading(true);
    try {
      await api(`/api/auth/${mode}`, { json: { email, password } });
      // Jawaban kenalan yang sudah diisi sebagai tamu (draf di perangkat ini) ikut disimpan ke akun ini
      const profileDone = await applyDraft();
      // Tujuan awal (mis. tautan yang dibagikan) tetap dibawa lewat daftar → onboarding
      if (isRegister && !profileDone) router.replace(next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding");
      else router.replace(next ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-card px-6 py-6 sm:px-12 lg:px-0 lg:py-0">
      {/* Desktop: baris 82px selebar layar seperti header landing (max-w-[110rem], lg:px-16), jadi logo tidak bergeser
          saat pindah dari landing ke sini */}
      <header className="flex shrink-0 items-center lg:mx-auto lg:h-[82px] lg:w-full lg:max-w-[110rem] lg:px-16">
        <Logo />
      </header>

      {/* Form Daftar (3 kolom + Google) harus muat satu layar laptop tanpa menggulir: padding tipis, subjudul satu baris,
          kolom isian tinggi standar. Hitung ulang tingginya bila menambah elemen. */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6 lg:max-w-[25rem] lg:pb-8 lg:pt-0">
        <div>
          {/* Desktop: judul di tengah dengan satu kata oranye, seperti judul hero landing */}
          <h1 className="text-3xl font-bold lg:text-center">
            {isRegister ? (
              <>
                Buat akun <span className="lg:text-primary">gratis</span>
              </>
            ) : (
              <>
                Selamat datang <span className="lg:text-primary">kembali!</span>
              </>
            )}
          </h1>
          <p className="mt-2 text-muted lg:text-center">
            {isRegister ? "Daftar untuk mulai belajar dari materi kuliahmu." : "Masuk untuk melanjutkan belajarmu."}
          </p>
          {google && (
            <div className="mt-6 space-y-4">
              <ErrorText>{googleError}</ErrorText>
              <GoogleButton from={isRegister ? "/register" : "/login"} next={next} />
              <OrDivider>{isRegister ? "atau daftar dengan email" : "atau masuk dengan email"}</OrDivider>
            </div>
          )}
          <form onSubmit={onSubmit} className={google ? "mt-4 space-y-4" : "mt-6 space-y-4"}>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="nama@email.com" autoComplete="email" />
            </div>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <Label htmlFor="password" className="mb-0">Kata sandi</Label>
                {!isRegister && (
                  <Link href="/lupa-sandi" className="text-sm font-semibold text-primary hover:underline">
                    Lupa kata sandi?
                  </Link>
                )}
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={isRegister ? 8 : undefined}
                placeholder={isRegister ? "Minimal 8 karakter" : "••••••••"}
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
            </div>
            {isRegister && (
              <div>
                <Label htmlFor="confirm">Ulangi kata sandi</Label>
                <Input id="confirm" name="confirm" type="password" required minLength={8} placeholder="Ketik ulang kata sandi" autoComplete="new-password" />
              </div>
            )}
            <ErrorText>{error || (google ? "" : googleError)}</ErrorText>
            <Button type="submit" className="w-full py-3.5 text-base" loading={loading}>
              {isRegister ? "Daftar Gratis" : "Masuk"}
            </Button>
          </form>
          {/* Persetujuan menempel di tombol Daftar (bagian dari aksinya); pindah Masuk ↔ Daftar paling bawah */}
          {isRegister && (
            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              Dengan mendaftar, kamu menyetujui{" "}
              <Link href="/ketentuan" className="font-semibold text-ink hover:underline">Ketentuan Layanan</Link> dan{" "}
              <Link href="/privasi" className="font-semibold text-ink hover:underline">Kebijakan Privasi</Link>.
            </p>
          )}
          <p className="mt-4 text-center text-sm text-muted">
            {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
            <Link href={(isRegister ? "/login" : "/register") + (next ? `?next=${encodeURIComponent(next)}` : "")} className="font-semibold text-primary hover:underline">
              {isRegister ? "Masuk" : "Daftar gratis"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
