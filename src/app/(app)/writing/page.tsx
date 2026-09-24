import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { LANGUAGES, TASK_TYPES } from "@/lib/english";
import { PageHeader } from "@/components/ui";
import { Essay } from "@/models/EnglishLab";
import { WritingForm } from "./WritingForm";
import { essayScore } from "./score";

export const metadata = { title: "Cek Tulisan" };

export default async function WritingPage() {
  const user = await requireUser();
  const essays = await Essay.find({ userId: user._id }).sort({ createdAt: -1 }).limit(30).select("taskType language text wordCount feedback.score feedback.band createdAt").lean();

  return (
    <>
      <PageHeader
        title="Cek Tulisan"
        description="Makalah, laporan, esai, atau bab skripsi — dalam bahasa Indonesia maupun Inggris. Dapat skor per aspek, koreksi yang dijelaskan, dan versi perbaikan."
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <WritingForm
          taskTypes={TASK_TYPES.map((t) => ({ key: t.key, label: t.label }))}
          languages={LANGUAGES.map((l) => ({ key: l.key, label: l.label }))}
        />
        <div>
          <h2 className="mb-3 text-lg font-bold">Riwayat</h2>
          {essays.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Tulisan yang sudah dinilai akan muncul di sini, jadi kamu bisa memantau perkembanganmu.</p>
          ) : (
            <ul className="space-y-2">
              {essays.map((e) => {
                const score = essayScore(e.feedback);
                return (
                  <li key={String(e._id)}>
                    <Link href={`/writing/${e._id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-primary/50">
                      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-base font-bold text-primary">{score ?? "–"}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{(e.text ?? "").slice(0, 60)}</span>
                        <span className="text-xs text-muted">
                          {TASK_TYPES.find((t) => t.key === e.taskType)?.label ?? "Bebas"} · {e.language === "id" ? "ID" : "EN"} · {timeAgo(e.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
