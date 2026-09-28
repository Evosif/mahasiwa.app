import { requireUser } from "@/lib/auth";
import { listCourses } from "@/lib/courses";
import { PageHeader } from "@/components/ui";
import { Material } from "@/models/Material";
import { CourseList, NewCourseButton } from "./CourseList";

export const metadata = { title: "Mata Kuliah" };

export default async function MataKuliahPage() {
  const user = await requireUser();
  const [courses, materials] = await Promise.all([
    listCourses(user._id),
    Material.find({ userId: user._id, subject: { $nin: ["", null] } }).select("subject").lean(),
  ]);
  const notes = new Map<string, number>();
  for (const m of materials) {
    const key = (m.subject ?? "").toLowerCase();
    notes.set(key, (notes.get(key) ?? 0) + 1);
  }

  return (
    <>
      <PageHeader title="Mata Kuliah" description="Kelola mata kuliah supaya materimu tersusun rapi." action={<NewCourseButton />} />
      <CourseList items={courses.map((c) => ({ ...c, notes: notes.get(c.name.toLowerCase()) ?? 0 }))} />
    </>
  );
}
