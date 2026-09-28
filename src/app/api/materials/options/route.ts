import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { courseNames } from "@/lib/courses";
import { defaultNoteSettings } from "@/lib/note-settings";
import { User } from "@/models/User";

/** Isi awal langkah "Atur Catatan": daftar mata kuliah + pilihan awal dari profil onboarding. */
export const GET = withAuth(async (_req, session) => {
  const [courses, user] = await Promise.all([courseNames(session.userId), User.findById(session.userId).select("preferences").lean()]);
  return NextResponse.json({ courses, defaults: defaultNoteSettings(user?.preferences) });
});
