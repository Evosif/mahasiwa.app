import { requireUser } from "@/lib/auth";
import { countdown, listCourses, upcomingExams } from "@/lib/courses";
import { PageBand } from "@/components/PageBand";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";
import { CourseList, NewCourseButton } from "./CourseList";

export const metadata = { title: "Mata Kuliah" };

/** Jumlah dokumen per nama mata kuliah (dibandingkan tanpa beda huruf besar/kecil). */
function countBySubject(rows: { subject?: string | null }[]) {
  const map = new Map<string, number>();
  for (const r of rows) {
    const key = (r.subject ?? "").toLowerCase();
    if (key) map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

export default async function MataKuliahPage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  // VARIAN SEMENTARA: ?v=2 = ubin map dua kolom di HP (untuk dibandingkan pemilik)
  const { v } = await searchParams;
  const user = await requireUser();
  const [courses, materials, predictions, exams] = await Promise.all([
    listCourses(user._id),
    Material.find({ userId: user._id, subject: { $nin: ["", null] } }).select("subject").lean(),
    ExamPrediction.find({ userId: user._id, subject: { $nin: ["", null] } }).select("subject").lean(),
    upcomingExams(user._id, 200),
  ]);
  const notes = countBySubject(materials);
  const preds = countBySubject(predictions);
  const examOf = new Map(exams.map((e) => [e.id, `${e.label} ${countdown(e.days)}`]));
  const items = courses.map((c) => ({
    ...c,
    notes: notes.get(c.name.toLowerCase()) ?? 0,
    predictions: preds.get(c.name.toLowerCase()) ?? 0,
    exam: examOf.get(c.id) ?? null,
  }));
  const totalNotes = items.reduce((n, c) => n + c.notes, 0);

  return (
    <>
      <PageBand
        pose="folder"
        title="Mata Kuliah"
        description="Kelompokkan materi per mata kuliah dan pasang tanggal ujiannya."
        stats={items.length ? [`${items.length} mata kuliah`, `${totalNotes} materi`] : undefined}
        action={<NewCourseButton />}
      />
      <CourseList items={items} variant={v === "2" ? 2 : 1} />
    </>
  );
}
