import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Mascot, type MascotPose } from "./Mascot";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";

const variants: Record<Variant, string> = {
  primary: "btn-3d bg-primary text-on-primary hover:brightness-105",
  secondary: "press border border-line bg-card text-ink hover:bg-raised",
  ghost: "press text-muted hover:bg-raised hover:text-ink",
  danger: "btn-3d-danger bg-danger-solid text-white hover:brightness-110",
  success: "btn-3d-success bg-success-solid text-white hover:brightness-110",
};

const sizes = {
  md: "rounded-xl px-5 py-2.5 text-sm font-semibold",
  /** Tombol utama di popup (seperti pelajarin.ai): tinggi, tebal, sudut besar. */
  lg: "h-11 rounded-2xl px-6 text-sm font-bold pointer-coarse:h-[46px]",
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof sizes; loading?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 transition pointer-coarse:min-h-[44px]",
        // Saat memuat tetap berwarna penuh (ada spinner); hanya tombol nonaktif biasa yang dipudarkan
        loading ? "cursor-wait" : "disabled:cursor-not-allowed disabled:opacity-50",
        sizes[size],
        variants[variant],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-line bg-card p-5", className)} {...props} />;
}

// Teks input 16px di HP: iOS otomatis zoom bila teks input di bawah 16px.
const field =
  "w-full rounded-xl border border-line bg-card px-4 py-2.5 text-[16px] sm:text-sm text-ink placeholder:text-muted outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15";

/** Kolom input di popup (45px, sudut besar, latar paper/60). */
export const popupField =
  "h-[45px] w-full rounded-2xl border-2 border-line bg-paper/60 px-4 text-[16px] text-ink outline-none transition-colors focus:border-primary sm:text-sm";
export const popupFieldDanger = popupField.replace("focus:border-primary", "focus:border-danger");

/** Dropdown pemilih percakapan/konteks di Chat (ada ikon di kiri). */
export const chatPicker = "h-10 rounded-full border-2 border-line bg-card pl-9 pr-3 text-sm font-medium pointer-coarse:h-[44px]";

// Default "off": tanpa atribut autocomplete, Chrome Android menampilkan baki saran isi-otomatis (sandi, kartu, alamat) di atas keyboard.
export function Input({ className, autoComplete = "off", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(field, className)} autoComplete={autoComplete} {...props} />;
}

export function Textarea({ className, autoComplete = "off", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "min-h-24 leading-relaxed", className)} autoComplete={autoComplete} {...props} />;
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-ink", className)} {...props} />;
}

type Tone = "primary" | "accent" | "sun" | "muted" | "success" | "info" | "danger";
const tones: Record<Tone, string> = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent-soft text-accent",
  sun: "bg-sun-soft text-sun",
  muted: "bg-raised text-muted",
  success: "bg-success-soft text-success",
  info: "bg-info-soft text-info",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ className, tone = "primary", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)} {...props} />;
}

/** Ikon dalam lingkaran berwarna (dipakai di kartu statistik & daftar). Melompat kecil saat kartu `group` disorot. */
export function IconChip({ children, tone = "primary", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return <span className={cn("icon-hop grid size-11 shrink-0 place-items-center rounded-full", tones[tone], className)}>{children}</span>;
}

/** Angka yang menghitung naik dari 0 saat halaman dibuka (.count-up di globals.css, tanpa JavaScript).
 *  Angka besar/pecahan ditampilkan apa adanya. Pembaca layar membaca teks tersembunyi, bukan hitungannya. */
export function CountUp({ value, delay = 0 }: { value: number; delay?: number }) {
  if (!Number.isInteger(value) || value < 0 || value > 9999) return <>{value}</>;
  return (
    <>
      <span aria-hidden className="count-up" style={{ "--count": value, animationDelay: `${delay}ms` } as React.CSSProperties} />
      <span className="sr-only">{value}</span>
    </>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="fade-up mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Layar kosong dengan maskot; `pose` = adegan yang sesuai halaman (lihat Mascot.tsx) supaya tidak sama di semua tempat. */
export function EmptyState({ pose, title, children }: { pose?: MascotPose; title: string; children?: React.ReactNode }) {
  return (
    <div className="fade-up flex flex-col items-center rounded-2xl border border-dashed border-line bg-card/50 px-6 py-10 text-center sm:p-12">
      <Mascot pose={pose} className="mb-3" />
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

/** Balok kerangka untuk loading.tsx; ukuran & sudut diatur lewat className (bentuk mengikuti isi aslinya). */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={cn("skeleton block", className)} style={style} />;
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-danger-soft px-4 py-2.5 text-sm text-danger">{children}</p>;
}
