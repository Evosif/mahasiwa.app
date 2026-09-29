"use client";

import { useState } from "react";
import { MailCheck, MessageCircleQuestion } from "lucide-react";
import { Button, ErrorText, Input, Label } from "@/components/ui";
import { api } from "@/lib/fetcher";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<null | boolean>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ email: boolean }>("/api/auth/forgot", { json: { email } });
      setSent(r.email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent !== null)
    return sent ? (
      <div role="status" className="rounded-2xl border-2 border-line bg-paper p-5">
        <p className="flex items-center gap-2 font-bold">
          <MailCheck className="size-5 text-success" /> Cek email kamu
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Kalau <b className="text-ink">{email}</b> terdaftar, tautan untuk membuat kata sandi baru sudah dikirim (berlaku 1 jam). Cek juga folder Spam.
        </p>
      </div>
    ) : (
      <div role="status" className="rounded-2xl border-2 border-line bg-paper p-5">
        <p className="flex items-center gap-2 font-bold">
          <MessageCircleQuestion className="size-5 text-info" /> Hubungi admin
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Pengiriman email belum aktif. Kirim email akunmu ke admin mahasiswa.app; admin akan memberimu tautan untuk membuat kata sandi baru.
        </p>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@kampus.ac.id" autoComplete="email" className="py-3" />
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="w-full py-3.5 text-base" loading={busy}>
        Kirim tautan
      </Button>
    </form>
  );
}
