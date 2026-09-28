import "server-only";
import { Types } from "mongoose";
import { Course } from "@/models/Course";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";

export const MAX_COURSE_NAME = 80;

export const EXAM_LABELS = ["UTS", "UAS", "Kuis", "Ujian"] as const;

/** Tanggal (WIB, YYYY-MM-DD) dari Date. */
const dayWIB = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Sisa hari dari hari ini (WIB) sampai tanggal ujian; 0 = hari ini. */
export function daysUntil(date: Date) {
  return Math.round((Date.parse(dayWIB(date)) - Date.parse(dayWIB(new Date()))) / 86_400_000);
}

/** "hari ini" / "besok" / "5 hari lagi". */
export const countdown = (days: number) => (days <= 0 ? "hari ini" : days === 1 ? "besok" : `${days} hari lagi`);

export type UpcomingExam = { id: string; name: string; label: string; date: string; days: number };

/** Ujian mata kuliah yang belum lewat, terdekat dulu. */
export async function upcomingExams(userId: UserId): Promise<UpcomingExam[]> {
  const today = new Date(`${dayWIB(new Date())}T00:00:00+07:00`);
  const rows = await Course.collection
    .find({ userId: new Types.ObjectId(String(userId)), examDate: { $gte: today } }, { projection: { name: 1, examDate: 1, examLabel: 1 } })
    .sort({ examDate: 1 })
    .limit(10)
    .toArray();
  return rows.map((c) => ({
    id: String(c._id),
    name: String(c.name),
    label: String(c.examLabel || "Ujian"),
    date: (c.examDate as Date).toISOString(),
    days: daysUntil(c.examDate as Date),
  }));
}

/** Nama mata kuliah dibandingkan tanpa membedakan huruf besar/kecil ("fisika" = "Fisika"). */
export const SAME_NAME = { locale: "en", strength: 2 } as const;

export const cleanCourseName = (name: unknown) => (typeof name === "string" ? name.trim().replace(/\s+/g, " ").slice(0, MAX_COURSE_NAME) : "");

type UserId = string | Types.ObjectId;
const oid = (id: UserId) => new Types.ObjectId(String(id));

/**
 * Semua mata kuliah pengguna. Nama mata kuliah dari materi/prediksi lama (sebelum ada model Course)
 * otomatis dibuatkan dokumennya supaya bisa diubah nama & dihapus.
 */
export async function listCourses(userId: UserId): Promise<{ id: string; name: string }[]> {
  const uid = oid(userId);
  const [courses, subjects, predSubjects] = await Promise.all([
    Course.find({ userId: uid }).select("name").lean(),
    Material.distinct("subject", { userId: uid }) as Promise<string[]>,
    ExamPrediction.distinct("subject", { userId: uid }) as Promise<string[]>,
  ]);
  const known = new Set(courses.map((c) => c.name.toLowerCase()));
  const missing = new Map<string, string>();
  for (const s of [...subjects, ...predSubjects]) {
    const name = s?.trim();
    if (name && !known.has(name.toLowerCase())) missing.set(name.toLowerCase(), name);
  }
  if (missing.size) {
    await Course.bulkWrite(
      [...missing.values()].map((name) => ({
        updateOne: { filter: { userId: uid, name }, update: { $setOnInsert: { userId: uid, name } }, upsert: true },
      })),
    );
    return listCourses(userId);
  }
  return courses.map((c) => ({ id: String(c._id), name: c.name })).sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export async function courseNames(userId: UserId) {
  return (await listCourses(userId)).map((c) => c.name);
}

/** Pastikan mata kuliah ada; nama yang sama (beda huruf besar/kecil) memakai ejaan yang sudah tersimpan. */
export async function ensureCourse(userId: UserId, raw: unknown) {
  const name = cleanCourseName(raw);
  if (!name) return "";
  const saved = (await courseNames(userId)).find((n) => n.toLowerCase() === name.toLowerCase());
  if (saved) return saved;
  const uid = oid(userId);
  await Course.updateOne({ userId: uid, name }, { $setOnInsert: { userId: uid, name } }, { upsert: true });
  return name;
}

/** Ganti nama mata kuliah di semua materi & prediksi yang memakainya (`to` = "" untuk melepas). */
export async function moveCourseItems(userId: UserId, from: string, to: string) {
  const uid = oid(userId);
  await Promise.all([
    Material.updateMany({ userId: uid, subject: from }, { $set: { subject: to } }).collation(SAME_NAME),
    ExamPrediction.updateMany({ userId: uid, subject: from }, { $set: { subject: to } }).collation(SAME_NAME),
  ]);
}
