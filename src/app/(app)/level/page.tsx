import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { XP } from "@/lib/xp";
import { LEVEL_LADDER, MAX_TITLED_LEVEL, TIERS, levelFromXp } from "@/lib/levels";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, CountUp, IconChip, PageHeader } from "@/components/ui";

export const metadata = { title: "Level" };

const panel = "rounded-3xl border-2 border-line bg-card";

const EARN = [
  { label: "Selesai membaca satu bab", xp: XP.chapter },
  { label: "Jelaskan dengan kata-katamu (nilai ≥ 60)", xp: XP.explain },
  { label: "Tiap jawaban kuis yang benar", xp: XP.quizPerCorrect },
  { label: "Latihan Soal Ujian (nilai ≥ 60)", xp: XP.essay },
  { label: "Mengulang flashcard yang jatuh tempo", xp: XP.flashcardReview },
  { label: "Materi baru selesai diproses", xp: XP.upload },
  { label: "Prediksi soal ujian selesai dibuat", xp: XP.examPrediction },
];

export default async function LevelPage() {
  const user = await requireUser();
  const lvl = levelFromXp(user.xp);
  const TierIcon = lvl.tier.icon;
  const here = Math.min(lvl.level, MAX_TITLED_LEVEL);

  return (
    <div className="mx-auto max-w-[1040px]">
      <PageHeader title="Level" description="Kumpulkan XP dari belajar untuk naik level. Tiap level punya gelarnya sendiri." />

      {/* Level sekarang */}
      <section className={cn(panel, "fade-up p-5 sm:p-7")}>
        <div className="flex items-center gap-4">
          <IconChip tone={lvl.tier.tone} className="size-14!">
            <TierIcon className="size-7" />
          </IconChip>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              Level {lvl.level} · Tahap {lvl.tier.name}
            </p>
            <h2 className="truncate text-2xl font-bold">{lvl.title}</h2>
          </div>
          <div className="hidden shrink-0 text-right sm:block">
            <p className="font-display text-2xl font-bold leading-none tabular-nums">
              <CountUp value={user.xp} delay={120} />
            </p>
            <p className="mt-1 text-xs text-muted">total XP</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="tabular-nums">
            <b className="text-ink">{formatNumber(lvl.current)}</b> / {formatNumber(lvl.needed)} XP
          </span>
          <span>
            {formatNumber(lvl.needed - lvl.current)} XP lagi ke Level {lvl.level + 1} · <b className="text-ink">{lvl.nextTitle}</b>
          </span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-raised">
          <div className="level-progress bar-grow h-full rounded-full" style={{ width: `${Math.max(lvl.progress * 100, 2)}%` }} />
        </div>
      </section>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        {/* Tangga level */}
        <section className={cn(panel, "fade-up p-5 sm:p-7")} style={{ animationDelay: "80ms" }}>
          <h2 className="text-lg font-bold">Semua level</h2>
          {TIERS.map((tier) => {
            const rows = LEVEL_LADDER.filter((r) => r.tier === tier);
            return (
              <div key={tier.key} className="mt-5">
                <div className="flex items-center gap-2.5">
                  <IconChip tone={tier.tone} className="size-8!">
                    <tier.icon className="size-4" />
                  </IconChip>
                  <p className="font-semibold">Tahap {tier.name}</p>
                  <p className="text-xs text-muted">
                    Level {rows[0].level}–{rows[rows.length - 1].level}
                  </p>
                </div>
                <ol className="mt-1.5 divide-y divide-line">
                  {rows.map((r) => {
                    const done = r.level < here;
                    const now = r.level === here;
                    return (
                      <li key={r.level} className="flex items-center gap-3 py-2.5" aria-current={now ? "step" : undefined}>
                        <span
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold tabular-nums",
                            now ? "bg-primary text-on-primary" : done ? "bg-success-soft text-success" : "bg-raised text-muted",
                          )}
                        >
                          {r.level}
                        </span>
                        <span className={cn("min-w-0 flex-1 truncate text-sm", now ? "font-bold" : done ? "font-medium" : "text-muted")}>{r.title}</span>
                        {now ? (
                          <Badge>Sekarang</Badge>
                        ) : done ? (
                          <Check className="size-4 shrink-0 text-success" strokeWidth={3} aria-label="Sudah dicapai" />
                        ) : (
                          <span className="shrink-0 text-xs tabular-nums text-muted">{formatNumber(r.xp)} XP</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
          <p className="mt-4 text-xs text-muted">
            Setelah Level {MAX_TITLED_LEVEL}, levelmu tetap naik dengan gelar {LEVEL_LADDER[MAX_TITLED_LEVEL - 1].title}.
          </p>
        </section>

        {/* Sumber XP */}
        <section className={cn(panel, "fade-up p-5 sm:p-6 lg:sticky lg:top-6")} style={{ animationDelay: "120ms" }}>
          <h2 className="text-lg font-bold">Cara dapat XP</h2>
          <ul className="mt-2 divide-y divide-line">
            {EARN.map((e) => (
              <li key={e.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span>{e.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-sun">+{e.xp}</span>
              </li>
            ))}
          </ul>
          <Link href="/bantuan/xp-dan-level" className="mt-3 inline-flex items-center gap-0.5 text-sm font-semibold text-primary hover:underline">
            Aturan lengkap <ChevronRight className="size-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
