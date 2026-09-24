import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";

const variants: Record<Variant, string> = {
  primary: "btn-3d bg-primary text-on-primary hover:brightness-105",
  accent: "btn-3d bg-primary text-on-primary hover:brightness-105",
  secondary: "border border-line bg-card text-ink hover:bg-raised",
  ghost: "text-muted hover:bg-raised hover:text-ink",
  danger: "bg-danger text-white hover:brightness-110",
};

export function Button({
  variant = "primary",
  loading,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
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

const field =
  "w-full rounded-xl border border-line bg-card px-4 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(field, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "min-h-24 leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(field, "cursor-pointer", className)} {...props} />;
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

/** Ikon dalam lingkaran berwarna (dipakai di kartu statistik & daftar). */
export function IconChip({ children, tone = "primary", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", tones[tone], className)}>{children}</span>;
}

export function PageHeader({ title, description, action, eyebrow }: { title: string; description?: string; action?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">{eyebrow}</p>}
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-card/50 p-12 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-primary-soft text-primary [&_svg]:size-6">{icon}</div>
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  );
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="rounded-xl bg-danger-soft px-4 py-2.5 text-sm text-danger">{children}</p>;
}

/** Skor dengan bar progres (Cek Tulisan & Speaking). */
export function ScoreBar({ label, value, max = 9 }: { label: string; value: number; max?: number }) {
  const pct = Math.max(0, Math.min(1, value / max)) * 100;
  const color = pct >= 75 ? "bg-success" : pct >= 55 ? "bg-sun" : "bg-primary";
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="text-base font-bold">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-raised">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
