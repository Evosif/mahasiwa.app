"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ErrorText, Input, Label } from "@/components/ui";
import { api } from "@/lib/fetcher";

export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!token)
    return (
      <p className="rounded-2xl border-2 border-line bg-paper p-5 text-sm text-muted">
        Tautan tidak lengkap.{" "}
        <Link href="/lupa-sandi" className="font-semibold text-primary hover:underline">
          Minta tautan baru
        </Link>
      </p>
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    if (password !== confirm) return setError("Ulangi kata sandi dengan sama persis.");
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/reset", { json: { token, password } });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <Label htmlFor="password">Kata sandi baru</Label>
        <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="py-3" />
      </div>
      <div>
        <Label htmlFor="confirm">Ulangi kata sandi baru</Label>
        <Input id="confirm" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className="py-3" />
      </div>
      <ErrorText>{error}</ErrorText>
      {error.includes("tidak berlaku") && (
        <p className="text-sm">
          <Link href="/lupa-sandi" className="font-semibold text-primary hover:underline">
            Minta tautan baru
          </Link>
        </p>
      )}
      <Button type="submit" className="w-full py-3.5 text-base" loading={busy}>
        Simpan & masuk
      </Button>
    </form>
  );
}
