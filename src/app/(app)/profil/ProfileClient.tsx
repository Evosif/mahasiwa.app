"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, KeyRound, Loader2, LogOut, Trash2 } from "lucide-react";
import { Button, ErrorText, Input, popupField, popupFieldDanger, popupLabel } from "@/components/ui";
import { api } from "@/lib/fetcher";
import { Avatar } from "@/components/Avatar";
import { CampusField } from "@/components/CampusField";
import { Modal, ModalActions } from "@/components/Modal";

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

export function ProfileForm({ name, university, universityCode, campus, children }: { name: string; university: string; universityCode: string; campus?: { code: string; name: string; province: string; domain?: string }; children?: React.ReactNode }) {
  const router = useRouter();
  const [form, setForm] = useState({ name, university, universityCode });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const dirty = form.name !== name || form.university !== university || form.universityCode !== universityCode;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      const saved = await api<{ name: string; university: string; universityCode: string }>("/api/profile", { method: "PATCH", json: form });
      setForm({ name: saved.name, university: saved.university, universityCode: saved.universityCode });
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
        <Field id="uni" title="Kampus" desc="XP-mu ikut membawa nama kampus di Leaderboard">
          <CampusField id="uni" name={form.university} code={form.universityCode} campus={campus} onChange={(university, universityCode) => setForm((current) => ({ ...current, university, universityCode }))} />
        </Field>
        {children}
      </div>
      <ErrorText>{error}</ErrorText>
      {(dirty || msg) && (
        <div className="mt-3 flex items-center justify-end gap-3">
          {msg && !dirty && <span role="status" className="text-sm text-success">{msg}</span>}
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

type PasswordForm = { current: string; next: string; confirm: string };

function PasswordDialog({ email, onClose, onDone }: { email: string; onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState<PasswordForm>({ current: "", next: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.next.length < 8) return setError("Kata sandi baru minimal 8 karakter.");
    if (form.next !== form.confirm) return setError("Ulangi kata sandi baru dengan sama persis.");
    setSaving(true);
    setError("");
    try {
      await api("/api/profile/password", { method: "PUT", json: { current: form.current, next: form.next } });
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const field = (key: keyof PasswordForm, label: string, autoComplete: string) => (
    <div>
      <label htmlFor={`pw-${key}`} className={popupLabel}>{label}</label>
      <input
        id={`pw-${key}`}
        type={show ? "text" : "password"}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        autoComplete={autoComplete}
        autoFocus={key === "current"}
        required
        maxLength={200}
        className={popupField}
      />
    </div>
  );

  return (
    <Modal title="Ubah kata sandi" description="Masukkan kata sandi saat ini, lalu kata sandi baru (minimal 8 karakter)." onClose={onClose} onSubmit={submit} locked={saving}>
      {/* Untuk pengelola kata sandi browser: akun mana yang kata sandinya diganti */}
      <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
      <div className="mt-5 space-y-4">
        {field("current", "Kata sandi saat ini", "current-password")}
        {field("next", "Kata sandi baru", "new-password")}
        {field("confirm", "Ulangi kata sandi baru", "new-password")}
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-primary" />
          Tampilkan kata sandi
        </label>
      </div>
      {error && <div className="mt-4"><ErrorText>{error}</ErrorText></div>}
      <ModalActions onCancel={onClose} disabled={saving}>
        <Button type="submit" size="lg" loading={saving}>Simpan</Button>
      </ModalActions>
    </Modal>
  );
}

/** Tombol "Ubah kata sandi" di bagian Akun Profil + popupnya. */
export function PasswordChange({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary"
      >
        <KeyRound className="size-4" /> Ubah kata sandi
      </button>
      {done && <p role="status" className="mt-2 text-center text-sm text-success sm:text-right">Kata sandi berhasil diganti.</p>}
      {open && (
        <PasswordDialog
          email={email}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            setDone(true);
          }}
        />
      )}
    </div>
  );
}

export function AccountActions() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const res = await fetch("/api/auth/logout", { method: "POST" });
          if (!res.ok) return;
          router.replace("/login");
          router.refresh();
        } catch {
          // koneksi gagal: tombol aktif lagi supaya bisa dicoba ulang
        } finally {
          setBusy(false);
        }
      }}
      className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold text-danger transition hover:border-danger hover:bg-danger-soft disabled:opacity-50"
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

/**
 * Unggah / hapus foto profil, dipakai avatar di pita dan baris "Foto profil" di Akun (dua tempat, satu logika).
 * Foto dipotong persegi di perangkat (`toSquareJpeg`) sebelum dikirim.
 */
function useAvatarPhoto() {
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

  const fileInput = <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />;
  return { busy, error, open: () => input.current?.click(), remove, fileInput };
}

/**
 * `true` sesaat setelah komponen terpasang. Isian cincin dimulai dari sini, bukan saat halaman dirender: animasi
 * yang berjalan bersamaan dengan hidrasi tidak kebagian frame (cincin langsung tampak penuh).
 */
function usePlayAfterMount(ms = 150) {
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setPlay(true), ms);
    return () => window.clearTimeout(id);
  }, [ms]);
  return play;
}

/**
 * Cincin progres level di sekeliling avatar (permintaan pemilik: "level itu jadi ring di profile user"), di kartu
 * header Profil yang menyatu dengan latar halaman (tanpa kartu). Dulu di atas pita jingga: warna apa pun bentrok di sana (biru: "desainer bodoh";
 * oranye/amber hilang; putih hambar), jadi pitanya yang diganti kartu. Warna HIJAU (pemilik: "dopamin user naik,
 * bisa warna hijau"; hijau = progres/berhasil di app ini): busur `--flat-green` + alas 3D tipis
 * `--flat-orange-deep` `--flat-green-deep` (seperti tombol `.btn-3d`) di alur `--line` (terlihat di latar `--paper`). Tanpa glow,
 * tanpa kilau. Busur mengisi sekali (`.ring-arc`, transisi 0,9 dtk setelah `play`); "Kurangi animasi" = langsung penuh.
 */
function AvatarRing({ pct, play, debug = false }: { pct: number; play: boolean; debug?: boolean }) {
  const R = 42;
  const C = 2 * Math.PI * R;
  const shown = debug ? 100 : pct > 0 ? Math.max(pct, 6) : 0;
  const len = (shown / 100) * C;
  const arc = (stroke: string, dy: number) => (
    <g transform={`translate(0 ${dy}) rotate(-90 50 50)`}>
      <circle
        cx="50"
        cy="50"
        r={R}
        fill="none"
        stroke={stroke}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${C} ${C}`}
        strokeDashoffset={play ? C - len : C}
        className="ring-arc"
      />
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 size-full">
      <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line)" strokeWidth="8" />
      {shown > 0 && (
        <>
          {arc("var(--flat-green-deep)", 1.6)}
          {arc("var(--flat-green)", 0)}
        </>
      )}
    </svg>
  );
}

/**
 * Avatar besar di header Profil: foto pengguna atau kepala Maha (placeholder), dikelilingi cincin progres level
 * (angka levelnya ada di teks samping avatar, hijau sewarna cincin; lencana di cincin ditolak pemilik). Klik avatar =
 * ganti foto (overlay kamera saat hover/fokus); ganti/hapus juga ada di Akun.
 */
export function AvatarPicker({
  id,
  name,
  v,
  level,
  pct,
  xpLabel,
  debug = false,
}: {
  id: string;
  name: string;
  v: number;
  level: number;
  pct: number;
  /** teks rasio XP untuk tooltip/label aksesibilitas cincin, mis. "80 / 150 XP" */
  xpLabel: string;
  debug?: boolean;
}) {
  const photo = useAvatarPhoto();
  const play = usePlayAfterMount();
  return (
    <div className="flex shrink-0 flex-col items-center">
      <div
        className="relative grid size-[140px] place-items-center rounded-full sm:size-[148px] lg:size-[164px]"
        role="progressbar"
        aria-label={`Level ${level}, ${xpLabel}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        title={`Level ${level} · ${xpLabel}`}
        data-ring-debug={debug ? "true" : undefined}
      >
        <AvatarRing pct={pct} play={play} debug={debug} />
        <button
          type="button"
          onClick={photo.open}
          disabled={photo.busy}
          className="press group relative block rounded-full bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          aria-label={v > 0 ? "Ganti foto profil" : "Tambah foto profil"}
        >
          <Avatar id={id} name={name} v={v} className="size-[94px] sm:size-[100px] lg:size-[110px]" />
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera className="size-6" strokeWidth={2.2} />
          </span>
          {photo.busy && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white">
              <Loader2 className="size-6 animate-spin" />
            </span>
          )}
        </button>
      </div>
      {photo.fileInput}
      {photo.error && <p className="mt-3 max-w-44 rounded-lg bg-danger-soft px-2 py-1 text-center text-xs text-danger">{photo.error}</p>}
    </div>
  );
}

/** Baris "Foto profil" di Akun: pratinjau kecil + Tambah/Ganti foto + Hapus (bila ada foto). */
export function PhotoRow({ id, name, v }: { id: string; name: string; v: number }) {
  const photo = useAvatarPhoto();
  return (
    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
      <Avatar id={id} name={name} v={v} className="size-11 ring-2 ring-line" />
      <button
        type="button"
        onClick={photo.open}
        disabled={photo.busy}
        className="press flex flex-1 items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50 sm:flex-none sm:px-4"
      >
        {photo.busy ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} {v > 0 ? "Ganti foto" : "Tambah foto"}
      </button>
      {v > 0 && (
        <button
          type="button"
          onClick={photo.remove}
          disabled={photo.busy}
          aria-label="Hapus foto"
          title="Hapus foto"
          className="grid size-10 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:text-danger disabled:opacity-50"
        >
          <Trash2 className="size-[18px]" strokeWidth={1.8} />
        </button>
      )}
      {photo.fileInput}
      {photo.error && <p className="basis-full text-xs text-danger">{photo.error}</p>}
    </div>
  );
}

/**
 * Hapus akun permanen (semua materi, catatan, kartu, kuis, riwayat). Konfirmasi dengan kata sandi + ketik HAPUS;
 * akun Google tanpa kata sandi (`hasPassword` false) mengetik emailnya sendiri sebagai gantinya.
 */
export function DeleteAccount({ email, hasPassword }: { email: string; hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/profile", { method: "DELETE", json: hasPassword ? { password } : { email: password } });
      window.location.replace("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold text-muted transition hover:border-danger hover:text-danger"
      >
        <Trash2 className="size-4" strokeWidth={1.8} /> Hapus akun
      </button>
      {open && (
        <Modal
          title="Hapus akun permanen?"
          description="Semua materi, catatan bab, flashcard, kuis, riwayat chat, XP, dan file yang kamu unggah akan dihapus dan tidak bisa dikembalikan."
          onClose={() => !busy && setOpen(false)}
          onSubmit={submit}
          locked={busy}
          role="alertdialog"
        >
          <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="del-pw" className={popupLabel}>{hasPassword ? "Kata sandi" : "Ketik email akunmu"}</label>
              {hasPassword ? (
                <input id="del-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required maxLength={200} autoFocus className={popupFieldDanger} />
              ) : (
                <input id="del-pw" type="email" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={email} autoComplete="off" required maxLength={200} autoFocus className={popupFieldDanger} />
              )}
            </div>
            <div>
              <label htmlFor="del-word" className={popupLabel}>
                Ketik <b className="text-danger">HAPUS</b> untuk konfirmasi
              </label>
              <input id="del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" className={popupFieldDanger} />
            </div>
          </div>
          <div className="mt-3 empty:hidden">
            <ErrorText>{error}</ErrorText>
          </div>
          <ModalActions onCancel={() => setOpen(false)} disabled={busy}>
            <Button variant="danger" size="lg" loading={busy} disabled={!password || word.trim().toUpperCase() !== "HAPUS"}>
              Hapus akun
            </Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}

/** Saklar "Tampil di Leaderboard" (pilihan privasi pengguna). */
export function BoardVisibility({ initial }: { initial: boolean }) {
  const [shown, setShown] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    const next = !shown;
    setShown(next);
    setBusy(true);
    try {
      await api("/api/profile/privacy", { method: "PUT", json: { boardOptOut: !next } });
    } catch {
      setShown(!next);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center justify-end gap-3">
      <span className="text-sm text-muted">{shown ? "Tampil" : "Disembunyikan"}</span>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-label="Tampil di Leaderboard"
        disabled={busy}
        onClick={toggle}
        className={`relative flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${shown ? "bg-primary" : "bg-line"}`}
      >
        <span className={`size-5 rounded-full bg-card shadow transition-transform ${shown ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}
