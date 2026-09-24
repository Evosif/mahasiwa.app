"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, LogOut, Moon, Sun, Trash2 } from "lucide-react";
import { Button, ErrorText, Input } from "@/components/ui";
import { setTheme } from "@/components/ThemeToggle";
import { api } from "@/lib/fetcher";
import { Avatar } from "@/components/Avatar";

function Field({ id, title, desc, children }: { id: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <label htmlFor={id} className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{desc}</p>
      </label>
      <div className="shrink-0 sm:w-64">{children}</div>
    </div>
  );
}

export function ProfileForm({ name, university, children }: { name: string; university: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [form, setForm] = useState({ name, university });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const dirty = form.name !== name || form.university !== university;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      await api("/api/profile", { method: "PATCH", json: form });
      setMsg("Tersimpan");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-1">
      <div className="divide-y divide-line">
        <Field id="name" title="Nama Panggilan" desc="Nama yang dipakai AI saat menyapamu">
          <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={40} />
        </Field>
        <Field id="uni" title="Kampus" desc="Opsional, tampil di profil kamu">
          <Input id="uni" value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} placeholder="Universitas …" maxLength={100} />
        </Field>
        {children}
      </div>
      <ErrorText>{error}</ErrorText>
      {(dirty || msg) && (
        <div className="mt-3 flex items-center justify-end gap-3">
          {msg && !dirty && <span className="text-sm text-success">{msg}</span>}
          {dirty && (
            <Button type="submit" loading={saving}>
              Simpan Perubahan
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

export function ThemeSelect() {
  const opt = "flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition";
  return (
    <div className="flex gap-1 rounded-xl border border-line bg-raised p-1">
      <button type="button" onClick={() => setTheme("light")} className={`${opt} bg-card text-primary shadow-sm dark:bg-transparent dark:text-muted dark:shadow-none`}>
        <Sun className="size-4" /> Terang
      </button>
      <button type="button" onClick={() => setTheme("dark")} className={`${opt} text-muted dark:bg-card dark:text-primary dark:shadow-sm`}>
        <Moon className="size-4" /> Gelap
      </button>
    </div>
  );
}

export function AccountActions() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
      className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold text-danger transition hover:border-danger hover:bg-danger-soft"
    >
      <LogOut className="size-4" /> Keluar dari akun
    </button>
  );
}

/** Potong tengah jadi persegi & kecilkan ke 320px JPEG sebelum diupload. */
async function toSquareJpeg(file: File) {
  const img = await createImageBitmap(file);
  const s = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 320;
  canvas.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320);
  return new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Gagal memproses foto"))), "image/jpeg", 0.88));
}

export function AvatarPicker({ id, name, v }: { id: string; name: string; v: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const blob = await toSquareJpeg(file).catch(() => {
        throw new Error("Foto tidak bisa dibaca. Coba JPG atau PNG.");
      });
      const fd = new FormData();
      fd.append("file", blob, "avatar.jpg");
      await api("/api/profile/avatar", { method: "POST", body: fd });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api("/api/profile/avatar", { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="group relative rounded-full"
        aria-label="Ganti foto profil"
      >
        <Avatar id={id} name={name} v={v} className="size-20 bg-gradient-to-br from-amber-400 to-orange-600 text-3xl text-white sm:size-24 sm:text-4xl" />
        <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100">
          <Camera className="size-6" />
        </span>
        {busy && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white">
            <Loader2 className="size-6 animate-spin" />
          </span>
        )}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="flex items-center gap-3 text-xs font-medium text-muted">
        <button type="button" onClick={() => input.current?.click()} disabled={busy} className="hover:text-primary">
          {v > 0 ? "Ganti foto" : "Tambah foto"}
        </button>
        {v > 0 && (
          <button type="button" onClick={remove} disabled={busy} className="hover:text-danger" aria-label="Hapus foto">
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
      {error && <p className="max-w-40 text-center text-xs text-danger">{error}</p>}
    </div>
  );
}
