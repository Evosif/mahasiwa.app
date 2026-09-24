import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Card } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { LessonPlan } from "@/models/EnglishLab";
import { PlanActions } from "./PlanActions";

export const metadata = { title: "Modul Ajar" };

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const p = await LessonPlan.findOne({ _id: id, userId: user._id }).lean();
  if (!p) notFound();

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/modul-ajar" className="text-sm font-semibold text-primary">
          ← Modul Ajar
        </Link>
        <PlanActions id={id} title={p.title ?? "modul-ajar"} />
      </div>
      <p className="no-print mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
        {p.subject ?? p.skill} · {p.grade} · {p.approach} · {p.duration} · {formatDate(p.createdAt)}
      </p>
      <Card className="p-6 sm:p-10">
        <div id="plan-content">
          <Markdown>{p.content || "_Modul masih dibuat atau gagal dibuat. Coba buat ulang._"}</Markdown>
        </div>
      </Card>
    </>
  );
}
