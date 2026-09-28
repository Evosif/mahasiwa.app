import { NextResponse } from "next/server";
import { withAuth, jsonError } from "@/lib/api";
import { SAME_NAME, cleanCourseName, moveCourseItems } from "@/lib/courses";
import { Course } from "@/models/Course";

/** Ganti nama mata kuliah (ikut mengganti nama di materi & prediksinya). */
export const PATCH = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const name = cleanCourseName(body.name);
  if (!name) return jsonError("Nama mata kuliah wajib diisi");
  const course = await Course.findOne({ _id: id, userId: session.userId });
  if (!course) return jsonError("Mata kuliah tidak ditemukan", 404);
  const clash = await Course.findOne({ userId: session.userId, name, _id: { $ne: id } }).collation(SAME_NAME).lean();
  if (clash) return jsonError(`Mata kuliah "${name}" sudah ada`, 409);
  const old = course.name;
  course.name = name;
  await course.save();
  await moveCourseItems(session.userId, old, name);
  return NextResponse.json({ ok: true });
});

/** Hapus mata kuliah. Materi & prediksinya tidak ikut terhapus, hanya dilepas dari mata kuliah ini. */
export const DELETE = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const course = await Course.findOneAndDelete({ _id: id, userId: session.userId });
  if (!course) return jsonError("Mata kuliah tidak ditemukan", 404);
  await moveCourseItems(session.userId, course.name, "");
  return NextResponse.json({ ok: true });
});
