import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { cleanCourseName, courseNames, ensureCourse } from "@/lib/courses";

export const GET = withAuth(async (_req, session) => NextResponse.json({ courses: await courseNames(session.userId) }));

export const POST = withAuth(async (req, session) => {
  const body = await req.json().catch(() => ({}));
  const name = cleanCourseName(body.name);
  if (!name) return jsonError("Nama mata kuliah wajib diisi");
  if ((await courseNames(session.userId)).some((n) => n.toLowerCase() === name.toLowerCase()))
    return jsonError(`Mata kuliah "${name}" sudah ada`, 409);
  return NextResponse.json({ name: await ensureCourse(session.userId, name) });
});
