/**
 * Moderasi akun oleh admin: blokir (sementara/permanen), sembunyikan dari peringkat, paksa keluar.
 * Pengecekan dipasang di src/lib/auth.ts (halaman & API) dan login; tampilan di /admin/pengguna/[id].
 */

type Bannable = { bannedAt?: Date | string | null; bannedUntil?: Date | string | null };

/** Blokir masih berlaku? (`bannedUntil` kosong = permanen) */
export function banActive(u: Bannable, now = Date.now()) {
  return !!u.bannedAt && (!u.bannedUntil || new Date(u.bannedUntil).getTime() > now);
}

/** Pilihan lama blokir (hari); 0 = permanen. */
export const BAN_DAYS = [1, 3, 7, 30, 0] as const;
export const banDaysLabel = (days: number) => (days ? `${days} hari` : "Permanen");

const fmt = (d: Date | string) =>
  new Date(d).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** "sampai 5 Okt 2026 14.00" atau "permanen". */
export const banUntilLabel = (u: Bannable) => (u.bannedUntil ? `sampai ${fmt(u.bannedUntil)} WIB` : "permanen");

/** Pesan untuk pengguna yang diblokir (login & API). */
export function banMessage(u: Bannable & { banReason?: string | null }) {
  const reason = u.banReason?.trim();
  return `Akunmu diblokir ${banUntilLabel(u)}.${reason ? ` Alasan: ${reason}` : ""}`;
}

/** Filter pengguna yang boleh tampil di leaderboard (tidak diblokir & tidak disembunyikan admin). */
// Diblokir, disembunyikan admin, atau memilih sendiri tidak tampil (Profil) → tidak masuk Leaderboard
export const ON_BOARD = { bannedAt: null, hideFromBoard: { $ne: true }, boardOptOut: { $ne: true } };

/** Nama tindakan di riwayat admin (AdminLog.action). */
export const ACTION_LABEL: Record<string, string> = {
  blokir: "Memblokir",
  "buka-blokir": "Membuka blokir",
  "paksa-keluar": "Memaksa keluar dari semua perangkat",
  sembunyikan: "Menyembunyikan dari peringkat",
  tampilkan: "Menampilkan lagi di peringkat",
  catatan: "Mengubah catatan admin",
  "tandai-uji": "Menandai sebagai akun uji (tidak dihitung di analisa)",
  "hapus-uji": "Menghitung lagi di analisa",
  "laporan-selesai": "Menandai laporan selesai",
  "laporan-buka": "Membuka lagi laporan",
  "bank-soal": "Menambah bank soal Duel Ranked (lama)",
  "reset-sandi": "Membuat tautan reset kata sandi",
  ekspor: "Mengekspor data pengguna",
};
