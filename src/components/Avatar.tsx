import { cn } from "@/lib/utils";

/** Foto profil; jatuh ke huruf awal nama bila belum ada foto. */
export function Avatar({ id, name, v, className }: { id: string; name: string; v?: number | null; className?: string }) {
  if (v)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/avatar/${id}?v=${v}`} alt={name} className={cn("shrink-0 rounded-full object-cover", className)} />
    );
  return <span className={cn("grid shrink-0 place-items-center rounded-full font-bold", className)}>{name.charAt(0).toUpperCase()}</span>;
}
