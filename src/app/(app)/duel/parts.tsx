import { Avatar, avatarTone } from "@/components/Avatar";
import { CampusLogo } from "@/components/CampusLogo";
import { cn } from "@/lib/utils";
import type { CampusView, Person } from "@/lib/duel";

/** Foto/huruf awal pemain duel. */
export function PersonAvatar({ p, className }: { p: Pick<Person, "id" | "name" | "avatarAt">; className?: string }) {
  return <Avatar id={p.id} name={p.name} v={p.avatarAt} className={cn(avatarTone(p.id), className)} />;
}

/** Logo kecil + nama pendek kampus ("UI", "UIN Jakarta"). */
export function CampusTag({ campus, className }: { campus: CampusView | null; className?: string }) {
  if (!campus) return <span className={cn("text-xs text-muted", className)}>Kampus belum diisi</span>;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-muted", className)} title={campus.name}>
      <CampusLogo name={campus.name} domain={campus.domain} className="size-4 rounded-full border-0 bg-transparent [&_img]:p-0 [&_svg]:size-3.5" />
      <span className="truncate">{campus.short}</span>
    </span>
  );
}

const RESULT = {
  menang: "bg-success-soft text-success",
  kalah: "bg-danger-soft text-danger",
  seri: "bg-raised text-muted",
} as const;

export function ResultBadge({ result }: { result: keyof typeof RESULT }) {
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold capitalize", RESULT[result])}>{result}</span>;
}
