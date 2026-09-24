import { withAuth, jsonError } from "@/lib/api";
import { User } from "@/models/User";

export const GET = withAuth<{ id: string }>(async (_req, _session, { id }) => {
  const u = await User.findById(id).select("+avatar +avatarType");
  if (!u?.avatar) return jsonError("Foto tidak ditemukan", 404);
  return new Response(new Uint8Array(u.avatar), {
    headers: {
      "Content-Type": u.avatarType || "image/jpeg",
      // URL berisi ?v=<avatarAt>, jadi aman di-cache lama
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
