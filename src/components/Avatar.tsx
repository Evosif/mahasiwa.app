import { cn } from "@/lib/utils";

/** Versi gambar avatar placeholder (naikkan bila `public/avatar-maha*.png` dibuat ulang lewat scripts/build-avatar.tsx). */
export const AVATAR_VERSION = 3;
/** Varian utama: kepala Maha tegak (mata, senyum, telinga, topi) terhimpit di bulatan putih. */
export const AVATAR_PLACEHOLDER = `/avatar-maha.png?v=${AVATAR_VERSION}`;
/** Varian lama yang disimpan (tidak dipakai halaman): close-up wajah + topi miring. */
export const AVATAR_PLACEHOLDER_FACE = `/avatar-maha-face.png?v=${AVATAR_VERSION}`;
/** Varian lama yang disimpan (tidak dipakai halaman): badan penuh terhimpit diagonal. */
export const AVATAR_PLACEHOLDER_BODY = `/avatar-maha-body.png?v=${AVATAR_VERSION}`;
/** Varian "terhimpit di dalam lingkaran" (2026-12-19): Maha besar & miring, sedikit penyet, menekan dinding bulatan. */
export const AVATAR_PLACEHOLDER_SQUISH = `/avatar-maha-squish.png?v=${AVATAR_VERSION}`;

/**
 * Dulu warna huruf awal; sekarang avatar tanpa foto selalu memakai gambar Maha terhimpit di bulatan putih
 * (`AVATAR_PLACEHOLDER`), jadi tidak ada warna teks/latar per pengguna. Fungsi dipertahankan supaya pemanggil lama
 * (`avatarTone(id)`) tidak perlu diubah; hasilnya kosong.
 */
export function avatarTone(_id: string) {
  void _id;
  return "";
}

/** Foto profil; bila belum ada foto, gambar placeholder Maha (kepala tegak terhimpit di lingkaran putih, prerendered). */
export function Avatar({ id, name, v, className }: { id: string; name: string; v?: number | null; className?: string }) {
  if (v)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/avatar/${id}?v=${v}`} alt={name} className={cn("shrink-0 rounded-full object-cover", className)} />
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={AVATAR_PLACEHOLDER}
      alt={name}
      draggable={false}
      className={cn("shrink-0 select-none rounded-full bg-white object-cover", className)}
    />
  );
}
