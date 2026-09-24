import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { User } from "@/models/User";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string") return jsonError("Email dan kata sandi wajib diisi");
  await connectDB();
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return jsonError("Email atau kata sandi salah", 401);
  await createSession({ userId: String(user._id), name: user.name });
  return NextResponse.json({ ok: true });
}
