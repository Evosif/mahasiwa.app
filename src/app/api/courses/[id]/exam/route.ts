import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { withAuth, jsonError } from "@/lib/api";
import { EXAM_LABELS } from "@/lib/courses";
import { Course } from "@/models/Course";

/** Atur (`{ date: "YYYY-MM-DD", label }`) atau hapus (`{ date: null }`) tanggal ujian mata kuliah. */
export const PUT = withAuth<{ id: string }>(async (req, session, { id }) => {
  const body = await req.json().catch(() => ({}));
  const filter = { _id: new Types.ObjectId(id), userId: new Types.ObjectId(session.userId) };
  // Lewat driver: field baru tetap tersimpan walau schema di server dev masih versi lama
  if (body.date === null) {
    const res = await Course.collection.updateOne(filter, { $unset: { examDate: "", examLabel: "" } });
    if (!res.matchedCount) return jsonError("Mata kuliah tidak ditemukan", 404);
    return NextResponse.json({ ok: true });
  }
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return jsonError("Tanggal ujian tidak valid");
  const date = new Date(`${body.date}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return jsonError("Tanggal ujian tidak valid");
  const label = (EXAM_LABELS as readonly string[]).includes(body.label) ? body.label : "Ujian";
  const res = await Course.collection.updateOne(filter, { $set: { examDate: date, examLabel: label } });
  if (!res.matchedCount) return jsonError("Mata kuliah tidak ditemukan", 404);
  return NextResponse.json({ ok: true });
});
