import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { User } from "@/models/User";

/** Pengaturan privasi pengguna: `{ boardOptOut }` = tidak tampil di Leaderboard. */
export const PUT = withAuth(async (req, session) => {
  const { boardOptOut } = await req.json().catch(() => ({}));
  if (typeof boardOptOut !== "boolean") return jsonError("Permintaan tidak valid");
  await User.updateOne({ _id: session.userId }, { $set: { boardOptOut } });
  return NextResponse.json({ ok: true });
});
