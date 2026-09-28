import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { User } from "@/models/User";
import { campusByCode, resolveCampus } from "@/lib/campuses";

const Body = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(40),
  university: z.string().trim().max(100).default(""),
  universityCode: z.string().trim().max(16).default(""),
});

export const PATCH = withAuth(async (req, session) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { universityCode, university, ...rest } = parsed.data;
  if (universityCode && !campusByCode(universityCode)) return jsonError("Kampus tidak ditemukan dalam daftar.");
  const campus = resolveCampus(universityCode, university);
  const saved = { ...rest, university: campus?.name ?? university, universityCode: campus?.code ?? "" };
  await User.updateOne({ _id: session.userId }, saved);
  await createSession({ userId: session.userId, name: parsed.data.name });
  // Kembalikan nilai yang sudah dinormalisasi agar form di klien tidak tetap "berubah" setelah disimpan.
  return NextResponse.json({ ok: true, ...saved });
});
