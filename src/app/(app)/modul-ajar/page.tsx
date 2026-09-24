import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { APPROACHES, GRADES, SUBJECTS } from "@/lib/english";
import { PageHeader } from "@/components/ui";
import { LessonPlan } from "@/models/EnglishLab";
import { LessonPlanForm } from "./LessonPlanForm";

export const metadata = { title: "Modul Ajar" };

export default async function ModulAjarPage() {
  const user = await requireUser();
  const plans = await LessonPlan.find({ userId: user._id, content: { $ne: "" } }).sort({ createdAt: -1 }).select("title grade subject skill createdAt").lean();

  return (
    <>
      <PageHeader
        title="Modul Ajar"
        description="Susun modul ajar Kurikulum Merdeka untuk semua mata pelajaran — lengkap dengan tujuan, langkah pembelajaran, asesmen, rubrik, dan LKPD. Cocok untuk microteaching & PPL."
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <LessonPlanForm grades={GRADES} subjects={SUBJECTS} approaches={APPROACHES} />
        <div>
          <h2 className="mb-3 text-lg font-semibold">Modul tersimpan</h2>
          {plans.length === 0 ? (
            <p className="text-sm text-muted">Belum ada modul ajar.</p>
          ) : (
            <ul className="space-y-2">
              {plans.map((p) => (
                <li key={String(p._id)}>
                  <Link href={`/modul-ajar/${p._id}`} className="block rounded-2xl border border-line bg-card p-3 hover:border-primary/50">
                    <span className="block truncate text-sm font-semibold">{p.title}</span>
                    <span className="text-xs text-muted">
                      {p.subject ?? p.skill} · {p.grade} · {formatDate(p.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
