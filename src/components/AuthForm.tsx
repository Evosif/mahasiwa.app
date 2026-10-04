"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Brain, CheckCircle2, FileText, Layers } from "lucide-react";
import { Button, ErrorText, Input, Label } from "./ui";
import { Logo } from "./Logo";
import { GoogleButton, OrDivider } from "./GoogleButton";
import { api } from "@/lib/fetcher";
import { googleErrorMessage } from "@/lib/google-errors";
import { applyDraft } from "@/lib/onboarding-draft";

/** `google` = "Masuk dengan Google" sudah dikonfigurasi di server (GOOGLE_CLIENT_ID/SECRET). */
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
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Form Daftar (3 kolom + Google) harus muat satu layar laptop tanpa menggulir: padding tipis, subjudul satu baris
          (lebar max-w-md), kolom isian tinggi standar. Hitung ulang tingginya bila menambah elemen. */}
      <div className="flex flex-col bg-card px-6 py-6 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6">
          <h1 className="text-3xl font-bold">{isRegister ? "Buat akun gratis" : "Selamat datang kembali!"}</h1>
          <p className="mt-2 text-muted">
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
      </div>

      <div className="relative hidden overflow-hidden bg-primary p-12 text-on-primary lg:flex lg:flex-col lg:justify-center">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 size-80 rounded-full bg-white/10" />
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight">Kuliah lebih ringan, nilai lebih tenang.</h2>
          <ul className="mt-8 space-y-4 text-lg">
            {[
              { i: FileText, t: "Ringkasan materi dalam hitungan detik" },
              { i: Layers, t: "Flashcard & kuis dari materimu sendiri" },
              { i: Brain, t: "AI Tutor yang menjelaskan sesuai gayamu" },
              { i: CheckCircle2, t: "Mind map & prediksi soal ujian per bab" },
            ].map(({ i: Icon, t }) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20">
                  <Icon className="size-5" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
