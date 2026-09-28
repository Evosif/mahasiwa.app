import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { DAILY, FIELDS, GOALS, LEVELS, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { User } from "@/models/User";
import { campusByCode, resolveCampus } from "@/lib/campuses";

const keys = <T extends { key: string }>(list: readonly T[]) => list.map((x) => x.key) as [string, ...string[]];

const Body = z.object({
  name: z.string().trim().min(2, "Nama panggilan minimal 2 karakter").max(40),
  university: z.string().trim().max(100).optional().default(""),
  universityCode: z.string().trim().max(16).optional().default(""),
  level: z.enum(keys(LEVELS)),
  field: z.enum(keys(FIELDS)),
  goals: z.array(z.enum(keys(GOALS))).min(1, "Pilih minimal satu tujuan").max(GOALS.length),
  dailyMinutes: z.number().refine((n) => DAILY.some((d) => d.minutes === n), "Target harian tidak valid"),
  studyTime: z.enum(keys(STUDY_TIMES)),
  styles: z.array(z.enum(keys(STYLES))).min(1, "Pilih minimal satu gaya belajar").max(STYLES.length),
  tone: z.enum(keys(TONES)),
});

export const POST = withAuth(async (req, session) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { name, university, universityCode, ...preferences } = parsed.data;
  if (universityCode && !campusByCode(universityCode)) return jsonError("Kampus tidak ditemukan dalam daftar.");
  const campus = resolveCampus(universityCode, university);
  const user = await User.findByIdAndUpdate(session.userId, {
    name,
    university: campus?.name ?? university,
    universityCode: campus?.code ?? "",
    major: FIELDS.find((f) => f.key === preferences.field)?.label ?? "",
    preferences,
    onboarded: true,
  });
  if (!user) return jsonError("Akun tidak ditemukan", 404);
  // Perbarui nama di sesi (dipakai sebagai nama penulis di komunitas).
  await createSession({ userId: session.userId, name });
  return NextResponse.json({ ok: true });
});
