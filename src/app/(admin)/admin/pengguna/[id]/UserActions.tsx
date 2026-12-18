"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, Copy, Eye, EyeOff, KeyRound, LogOut, UserCheck } from "lucide-react";
import { BAN_DAYS, banDaysLabel } from "@/lib/moderation";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { Button, ErrorText, Textarea } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type Action = { action: "blokir"; days: number; reason: string } | { action: "buka-blokir" } | { action: "paksa-keluar" } | { action: "sembunyikan"; hidden: boolean } | { action: "catatan"; note: string } | { action: "reset-sandi" };

const send = (id: string, body: Action) => api(`/api/admin/pengguna/${id}`, { json: body });

const btn = "inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-[13px] font-semibold transition-colors pointer-coarse:h-11 disabled:opacity-50";

/** Tindakan admin di kepala detail pengguna: blokir / buka blokir, paksa keluar, sembunyikan dari peringkat. */
export function UserActions({ id, name, banned, hidden }: { id: string; name: string; banned: boolean; hidden: boolean }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"blokir" | "buka" | "keluar" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  async function resetLink() {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ link: string }>(`/api/admin/pengguna/${id}`, { json: { action: "reset-sandi" } });
      setLink(r.link);
      setCopied(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function run(body: Action) {
    await send(id, body);
    setDialog(null);
    router.refresh();
  }

  async function toggleHidden() {
    setBusy(true);
    setError("");
    try {
      await run({ action: "sembunyikan", hidden: !hidden });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap gap-2">
        {banned ? (
          <button type="button" onClick={() => setDialog("buka")} className={cn(btn, "hover:border-success hover:text-success")}>
            <UserCheck className="size-4" strokeWidth={1.8} /> Buka blokir
          </button>
        ) : (
          <button type="button" onClick={() => setDialog("blokir")} className={cn(btn, "text-danger hover:border-danger")}>
            <Ban className="size-4" strokeWidth={1.8} /> Blokir
          </button>
        )}
        <button type="button" onClick={() => setDialog("keluar")} className={cn(btn, "hover:border-primary/50")}>
          <LogOut className="size-4" strokeWidth={1.8} /> Paksa keluar
        </button>
        <button type="button" onClick={toggleHidden} disabled={busy} className={cn(btn, "hover:border-primary/50")} title="Leaderboard">
          {hidden ? <Eye className="size-4" strokeWidth={1.8} /> : <EyeOff className="size-4" strokeWidth={1.8} />}
          {hidden ? "Tampilkan di peringkat" : "Sembunyikan dari peringkat"}
        </button>
        <button type="button" onClick={resetLink} disabled={busy} className={cn(btn, "hover:border-primary/50")} title="Untuk pengguna yang lupa kata sandi">
          <KeyRound className="size-4" strokeWidth={1.8} /> Tautan reset kata sandi
        </button>
      </div>
      {link && (
        <div className="flex w-full max-w-md items-center gap-2 rounded-2xl border-2 border-line bg-paper px-3 py-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate" title={link}>{link}</span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(link).catch(() => {});
              setCopied(true);
            }}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Tersalin" : "Salin"}
          </button>
        </div>
      )}
      {link && <p className="text-xs text-muted">Berlaku 24 jam, sekali pakai. Kirim hanya ke pemilik akun (cek dulu identitasnya).</p>}
      {error && <ErrorText>{error}</ErrorText>}

      {dialog === "blokir" && <BanDialog name={name} onClose={() => setDialog(null)} onSubmit={(days, reason) => run({ action: "blokir", days, reason })} />}
      <ConfirmDialog
        open={dialog === "buka"}
        tone="primary"
        title="Buka blokir?"
        message={`${name} bisa masuk dan memakai aplikasi lagi.`}
        confirmLabel="Buka blokir"
        onConfirm={() => run({ action: "buka-blokir" })}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "keluar"}
        tone="primary"
        title="Paksa keluar?"
        message={`${name} dikeluarkan dari semua perangkat dan harus masuk lagi. Berguna bila akunnya dipakai orang lain.`}
        confirmLabel="Keluarkan"
        onConfirm={() => run({ action: "paksa-keluar" })}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}

function BanDialog({ name, onClose, onSubmit }: { name: string; onClose: () => void; onSubmit: (days: number, reason: string) => Promise<void> }) {
  const [days, setDays] = useState<number>(7);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit(days, reason.trim());
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={`Blokir ${name}?`}
      description="Akun langsung keluar dari semua perangkat, tidak bisa masuk, dan tidak tampil di peringkat selama diblokir."
      onClose={onClose}
      onSubmit={submit}
      locked={busy}
    >
      <p className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Lama blokir</p>
      <div role="radiogroup" aria-label="Lama blokir" className="grid grid-cols-5 gap-1 rounded-2xl border-2 border-line bg-paper p-1">
        {BAN_DAYS.map((d) => (
          <button
            key={d}
            type="button"
            role="radio"
            aria-checked={days === d}
            onClick={() => setDays(d)}
            className={cn("h-9 rounded-xl text-[13px] font-semibold transition-colors pointer-coarse:h-11", days === d ? "bg-card text-ink shadow-sm dark:bg-raised" : "text-muted hover:text-ink")}
          >
            {d ? `${d} hr` : "Selamanya"}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">{banDaysLabel(days)}{days ? ", lalu otomatis terbuka." : ", sampai dibuka admin."}</p>
      <label htmlFor="ban-reason" className="mb-2 mt-5 block text-[12px] font-bold uppercase tracking-[0.08em] text-muted">
        Alasan <span className="font-semibold normal-case tracking-normal">(ditampilkan ke pengguna)</span>
      </label>
      <textarea id="ban-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Mis. spam, akun dipakai bersama, curang di peringkat" className="min-h-20 w-full resize-y rounded-2xl border-2 border-line bg-paper px-4 py-3 text-[16px] leading-relaxed text-ink outline-none transition-colors placeholder:text-muted focus:border-primary sm:text-sm" />
      {error && (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <ModalActions onCancel={onClose} disabled={busy}>
        <Button type="submit" variant="danger" size="lg" loading={busy}>
          Blokir akun
        </Button>
      </ModalActions>
    </Modal>
  );
}

/** Catatan internal admin untuk satu pengguna (disimpan saat tombol ditekan). */
export function NoteEditor({ id, initial }: { id: string; initial: string }) {
  const router = useRouter();
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      await send(id, { action: "catatan", note });
      setSaved(note);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="Tulis catatan…" className="min-h-40 rounded-2xl border-2 bg-paper/60" aria-label="Catatan admin" />
      <div className="mt-3 flex items-center justify-end gap-3">
        <span className="text-xs text-muted" aria-live="polite">{note === saved ? (saved ? "Tersimpan" : "") : "Belum disimpan"}</span>
        <Button onClick={save} loading={busy} disabled={note === saved}>
          Simpan catatan
        </Button>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </div>
  );
}
