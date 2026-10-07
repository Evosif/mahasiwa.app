/**
 * Level pengguna: XP untuk mencapai level n = 50·(n−1)²; level tidak dibatasi.
 * Gelar/rank per level ("Mahasiswa Baru" dst.) dihapus atas permintaan pemilik (2026-10-07), dan halaman /level
 * ikut dihapus: level hanya tampil sebagai angka + progres XP di kartu Level Dashboard dan chip di Profil.
 * Jangan tambahkan lagi gelar, tahap, atau halaman khusus level.
 */

/** XP total untuk mencapai level n. */
const xpForLevel = (level: number) => 50 * (level - 1) ** 2;

export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(xp, 0) / 50)) + 1;
  const curr = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level,
    progress: (xp - curr) / (next - curr), current: xp - curr, needed: next - curr, next,
  };
}
