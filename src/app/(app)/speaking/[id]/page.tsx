import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { SPEAKING_MODES } from "@/lib/english";
import { formatDate } from "@/lib/utils";
import { Badge, Card, ScoreBar } from "@/components/ui";
import { CorrectionList, HighlightedText, type Correction } from "@/components/Corrections";
import { SpeakButton } from "@/components/Speak";
import { Speaking } from "@/models/EnglishLab";

export const metadata = { title: "Hasil Speaking" };

export default async function SpeakingResult({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  const user = await requireUser();
  const s = await Speaking.findOne({ _id: id, userId: user._id }).lean();
  if (!s?.feedback) notFound();
  const f = s.feedback;
  const corrections = (f.corrections ?? []) as Correction[];
  const pace = (f.wpm ?? 0) < 90 ? "agak lambat" : (f.wpm ?? 0) > 170 ? "agak cepat" : "wajar";

  return (
    <>
      <Link href="/speaking" className="text-sm font-semibold text-primary">
        ← Speaking Practice
      </Link>
      <div className="mb-8 mt-4 flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {SPEAKING_MODES.find((m) => m.key === s.mode)?.label} · {formatDate(s.createdAt)}
          </p>
          <p className="mt-2 text-sm italic text-muted">{s.question}</p>
          <h1 className="mt-3 text-2xl font-semibold leading-snug">{f.overall}</h1>
        </div>
        <div className="text-center">
          <p className="text-6xl font-semibold leading-none text-primary">{f.band}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted">band</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-xl font-semibold">Transkrip jawabanmu</h2>
            <Card className="p-6">
              <HighlightedText text={s.transcript ?? ""} corrections={corrections} />
            </Card>
          </section>
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Contoh jawaban lebih baik</h2>
              <SpeakButton text={f.betterAnswer ?? ""} label="Dengarkan" />
            </div>
            <Card className="border-primary/30 bg-primary-soft/40 p-6">
              <p className="whitespace-pre-wrap text-[17px] leading-8">{f.betterAnswer}</p>
            </Card>
          </section>
          {f.tips?.length ? (
            <section>
              <h2 className="mb-3 text-xl font-semibold">Tips latihan berikutnya</h2>
              <ol className="space-y-2">
                {f.tips.map((t, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="text-lg font-semibold text-accent">{i + 1}</span>
                    <span className="pt-1">{t}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card className="space-y-4">
            <ScoreBar label="Fluency" value={f.scores?.fluency ?? 0} />
            <ScoreBar label="Grammar" value={f.scores?.grammar ?? 0} />
            <ScoreBar label="Vocabulary" value={f.scores?.vocabulary ?? 0} />
            <ScoreBar label="Coherence" value={f.scores?.coherence ?? 0} />
          </Card>
          <Card className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-3xl font-semibold">{f.wpm}</p>
              <p className="text-xs text-muted">kata/menit · {pace}</p>
            </div>
            <div>
              <p className="text-3xl font-semibold">{Math.round(s.duration ?? 0)}s</p>
              <p className="text-xs text-muted">durasi</p>
            </div>
          </Card>
          {f.fillers?.length ? (
            <div>
              <h3 className="mb-2 font-semibold">Kata pengisi</h3>
              <div className="flex flex-wrap gap-1.5">
                {f.fillers.map((x, i) => (
                  <Badge key={i} tone="sun">
                    {x}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
          {f.strengths?.length ? (
            <div>
              <h3 className="mb-2 font-semibold">Yang sudah bagus</h3>
              <ul className="space-y-1.5 text-sm">
                {f.strengths.map((x, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-primary">+</span> {x}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <h3 className="mb-3 font-semibold">Koreksi ({corrections.length})</h3>
            <CorrectionList corrections={corrections} />
          </div>
        </aside>
      </div>
    </>
  );
}
