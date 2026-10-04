import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuth, jsonError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, HAS_SEMESTER, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES, cleanProgram } from "@/lib/onboarding";
import { User } from "@/models/User";
import { campusByCode, resolveCampus } from "@/lib/campuses";
import { linkGuest } from "@/lib/guest-onboarding";

const keys = <T extends { key: string }>(list: readonly T[]) => list.map((x) => x.key) as [string, ...string[]];

const Body = z.object({
  name: z.string().trim().min(2, "Nama panggilan minimal 2 karakter").max(40),
  university: z.string().trim().max(100).optional().default(""),
  universityCode: z.string().trim().max(16).optional().default(""),
  level: z.enum(keys(LEVELS)),
  semester: z.enum(keys(SEMESTERS)).nullish(),
  program: z.string().max(120).optional().default(""),
  field: z.enum(keys(FIELDS)),
  goals: z.array(z.enum(keys(GOALS))).min(1, "Pilih minimal satu tujuan").max(GOALS.length),
  dailyMinutes: z.number().refine((n) => DAILY.some((d) => d.minutes === n), "Target harian tidak valid"),
  studyTime: z.enum(keys(STUDY_TIMES)),
  styles: z.array(z.enum(keys(STYLES))).min(1, "Pilih minimal satu gaya belajar").max(STYLES.length),
  tone: z.enum(keys(TONES)),
  // Opsional (boleh dilewati)
  examTypes: z.array(z.enum(keys(EXAM_TYPES))).max(EXAM_TYPES.length).optional().default([]),
  struggles: z.array(z.enum(keys(STRUGGLES))).max(STRUGGLES.length).optional().default([]),
  interests: z.array(z.enum(keys(INTERESTS))).max(INTERESTS.length).optional().default([]),
});

export const POST = withAuth(async (req, session) => {
  const raw = await req.json().catch(() => null);
  // Draf dari kenalan tanpa akun (`keepExisting`): akun yang sudah selesai kenalan tidak boleh tertimpa
  if (raw?.keepExisting) {
    const existing = await User.findById(session.userId).select("onboarded").lean();
    if (existing?.onboarded) {
      await linkGuest(raw.gid, session.userId, false); // catatan tamunya ditandai "masuk ke akun lama" untuk analisa admin
      return NextResponse.json({ ok: true, skipped: true });
    }
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return jsonError(parsed.error.issues[0].message);
  const { name, university, universityCode, ...rest } = parsed.data;
  const program = cleanProgram(rest.program);
  const preferences = {
    ...rest,
    program,
    // Semester hanya untuk jenjang kuliah; wajib dipilih di sana
    semester: HAS_SEMESTER.includes(rest.level) ? (rest.semester ?? null) : null,
  };
  if (HAS_SEMESTER.includes(rest.level) && !preferences.semester) return jsonError("Pilih semestermu dulu");
  if (universityCode && !campusByCode(universityCode)) return jsonError("Kampus tidak ditemukan dalam daftar.");
  const campus = resolveCampus(universityCode, university);
  const user = await User.findByIdAndUpdate(session.userId, {
    name,
    university: campus?.name ?? university,
    universityCode: campus?.code ?? "",
    major: program || (FIELDS.find((f) => f.key === preferences.field)?.label ?? ""),
    preferences,
    onboarded: true,
  });
  if (!user) return jsonError("Akun tidak ditemukan", 404);
  // Hanya kenalan pertama yang berasal dari tamu (bukan ubah profil dari Profil) yang ditautkan ke catatan tamu
  if (!user.onboarded) await linkGuest(raw?.gid, session.userId, true);
  // Perbarui nama di sesi (dipakai sebagai nama penulis di komunitas).
  await createSession({ userId: session.userId, name });
  return NextResponse.json({ ok: true });
});
