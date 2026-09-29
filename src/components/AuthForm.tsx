"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Brain, CheckCircle2, FileText, Layers } from "lucide-react";
import { Button, ErrorText, Input, Label } from "./ui";
import { Logo } from "./Logo";
import { api } from "@/lib/fetcher";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";
  const rawNext = params.get("next");
  const next = rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api(`/api/auth/${mode}`, { json: Object.fromEntries(new FormData(e.currentTarget)) });
      // Tujuan awal (mis. tautan yang dibagikan) tetap dibawa lewat daftar → onboarding
      if (isRegister) router.replace(next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding");
      else router.replace(next ?? "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col bg-card px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-bold">{isRegister ? "Buat akun gratis" : "Selamat datang kembali!"}</h1>
          <p className="mt-2 text-muted">{isRegister ? "Cukup email & kata sandi — kurang dari 1 menit." : "Masuk untuk melanjutkan belajarmu."}</p>
          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="kamu@kampus.ac.id" autoComplete="email" className="py-3" />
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
                className="py-3"
              />
            </div>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="w-full py-3.5 text-base" loading={loading}>
              {isRegister ? "Daftar Gratis" : "Masuk"}
            </Button>
            {isRegister && (
              <p className="text-center text-xs leading-relaxed text-muted">
                Dengan mendaftar, kamu menyetujui{" "}
                <Link href="/ketentuan" className="font-semibold text-ink hover:underline">Ketentuan Layanan</Link> dan{" "}
                <Link href="/privasi" className="font-semibold text-ink hover:underline">Kebijakan Privasi</Link>.
              </p>
            )}
          </form>
          <p className="mt-8 text-center text-sm text-muted">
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
