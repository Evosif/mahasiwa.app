import { withAuth, jsonError } from "@/lib/api";
import { adminFromSession } from "@/lib/admin";
import { banActive } from "@/lib/moderation";
import { User } from "@/models/User";

/**
 * Foto profil. Dilihat dari konteks yang memang menampilkannya: profil sendiri, halaman admin, atau pengguna yang
 * tampil publik (Leaderboard, syaratnya sama dengan ON_BOARD). Pengguna yang diblokir/disembunyikan/memilih tidak
 * tampil hanya bisa dilihat admin dan dirinya sendiri — foto bukan jalan untuk mengintip pengguna mana pun.
 */
export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const u = await User.findById(id).select("+avatar +avatarType bannedAt bannedUntil hideFromBoard boardOptOut onboarded");
  if (!u?.avatar) return jsonError("Foto tidak ditemukan", 404);
  if (String(u._id) !== session.userId && (!u.onboarded || u.hideFromBoard || u.boardOptOut || banActive(u))) {
    if (!(await adminFromSession(session.userId))) return jsonError("Foto tidak ditemukan", 404);
  }
  return new Response(new Uint8Array(u.avatar), {
    headers: {
      "Content-Type": u.avatarType || "image/jpeg",
      // URL berisi ?v=<avatarAt>, jadi aman di-cache lama
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
