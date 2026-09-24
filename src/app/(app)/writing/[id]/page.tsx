import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { ArrowLeft, CheckCircle2, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { TASK_TYPES, WRITING_ASPECTS } from "@/lib/english";
import { formatDate } from "@/lib/utils";
import { Card, ScoreBar } from "@/components/ui";
import { CorrectionList, HighlightedText, type Correction } from "@/components/Corrections";
import { CopyButton } from "@/components/CopyButton";
import { Essay } from "@/models/EnglishLab";
import { essayScore } from "../score";

export const metadata = { title: "Hasil Cek Tulisan" };

export default async function EssayResult({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const e = await Essay.findOne({ _id: id, userId: user._id }).lean();
  if (!e?.feedback) notFound();
  const f = e.feedback;
  const corrections = (f.corrections ?? []) as Correction[];
  const score = essayScore(f) ?? 0;
  const isNew = typeof f.score === "number";
  const s = f.scores ?? {};
  const bars = isNew
    ? WRITING_ASPECTS.map((a) => ({ label: a.label, value: Number(s[a.key as keyof typeof s] ?? 0), max: 100 }))
    : [
        { label: "Task response", value: s.task ?? 0, max: 9 },
        { label: "Coherence", value: s.coherence ?? 0, max: 9 },
        { label: "Lexical", value: s.lexical ?? 0, max: 9 },
        { label: "Grammar", value: s.grammar ?? 0, max: 9 },
      ];
  const verdict = score >= 85 ? "Sangat baik" : score >= 70 ? "Baik" : score >= 55 ? "Cukup" : "Perlu banyak perbaikan";

  return (
    <>
      <Link href="/writing" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Cek Tulisan
      </Link>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="flex flex-col justify-center p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            {TASK_TYPES.find((t) => t.key === e.taskType)?.label ?? "Tulisan"} · {e.wordCount} kata · {formatDate(e.createdAt)}
          </p>
          <p className="mt-3 text-xl font-semibold leading-snug">{f.overall}</p>
        </Card>
        <Card className="flex items-center gap-5 border-primary/40 p-6">
          <div className="relative grid size-24 shrink-0 place-items-center">
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" stroke="var(--raised)" />
              <circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" strokeLinecap="round" stroke="var(--primary)" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - score / 100)} />
            </svg>
            <span className="text-3xl font-bold">{score}</span>
          </div>
          <div>
            <p className="text-lg font-bold">{verdict}</p>
            <p className="text-sm text-muted">skor dari 100</p>
            {typeof f.band === "number" && <p className="mt-1 text-sm font-semibold text-primary">≈ IELTS band {f.band}</p>}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          {e.prompt && <p className="rounded-2xl border-l-4 border-primary bg-card px-5 py-3 text-sm text-muted">{e.prompt}</p>}
          <Card className="p-6 sm:p-8">
            <h2 className="mb-4 text-lg font-bold">Tulisanmu</h2>
            <HighlightedText text={e.text ?? ""} corrections={corrections} />
          </Card>
          <Card className="p-6 sm:p-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Versi perbaikan</h2>
              <CopyButton text={f.revised ?? ""} />
            </div>
            <p className="whitespace-pre-wrap text-[15px] leading-7">{f.revised}</p>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card className="space-y-4">
            {bars.map((b) => (
              <ScoreBar key={b.label} label={b.label} value={b.value} max={b.max} />
            ))}
          </Card>
          {f.strengths?.length ? (
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <CheckCircle2 className="size-5 text-success" /> Yang sudah bagus
              </h3>
              <ul className="space-y-2 text-sm text-muted">
                {f.strengths.map((x, i) => (
                  <li key={i}>• {x}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          {f.improvements?.length ? (
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-bold">
                <TrendingUp className="size-5 text-primary" /> Fokus perbaikan
              </h3>
              <ul className="space-y-2 text-sm text-muted">
                {f.improvements.map((x, i) => (
                  <li key={i}>• {x}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          <div>
            <h3 className="mb-3 font-bold">Koreksi ({corrections.length})</h3>
            <CorrectionList corrections={corrections} />
          </div>
        </aside>
      </div>
    </>
  );
}
