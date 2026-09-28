import { cn } from "@/lib/utils";

// Warna lembut untuk avatar huruf (tanpa foto), tetap sama untuk orang yang sama.
const AVATAR_TONES = ["bg-primary-soft text-primary", "bg-info-soft text-info", "bg-success-soft text-success", "bg-sun-soft text-sun", "bg-accent-soft text-accent"];
export function avatarTone(id: string) {
  let sum = 0;
  for (const ch of id) sum += ch.charCodeAt(0);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

/** Foto profil; jatuh ke huruf awal nama bila belum ada foto. */
export function Avatar({ id, name, v, className }: { id: string; name: string; v?: number | null; className?: string }) {
  if (v)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/avatar/${id}?v=${v}`} alt={name} className={cn("shrink-0 rounded-full object-cover", className)} />
    );
  return <span className={cn("grid shrink-0 place-items-center rounded-full font-bold", className)}>{name.charAt(0).toUpperCase()}</span>;
}
