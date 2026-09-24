import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { User } from "@/models/User";

const Body = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(40),
  university: z.string().trim().max(100).default(""),
});

export const PATCH = withAuth(async (req, session) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  await User.updateOne({ _id: session.userId }, parsed.data);
  await createSession({ userId: session.userId, name: parsed.data.name });
  return NextResponse.json({ ok: true });
});
