import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { User } from "@/models/User";

const MAX = 1024 * 1024; // 1 MB (klien sudah mengecilkan ke 320px)

function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

export const POST = withAuth(async (req, session) => {
  const form = await req.formData().catch(() => null);
  if (!form) return jsonError("File foto tidak valid");
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("File foto tidak ada");
  if (file.size > MAX) return jsonError("Ukuran foto maksimal 1 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type) return jsonError("Format foto harus JPG, PNG, atau WEBP");
  const avatarAt = Date.now();
  await User.updateOne({ _id: session.userId }, { avatar: buf, avatarType: type, avatarAt });
  return NextResponse.json({ ok: true, avatarAt });
});

export const DELETE = withAuth(async (_req, session) => {
  await User.updateOne({ _id: session.userId }, { $unset: { avatar: 1, avatarType: 1 }, avatarAt: 0 });
  return NextResponse.json({ ok: true });
});
