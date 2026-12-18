import { Check, Shield, Target } from "lucide-react";
import type { XpStatus } from "@/lib/xp";
import { cn } from "@/lib/utils";

/**
 * Kemajuan target XP harian di layar hasil latihan (kuis, sesi flashcard), seperti "daily goal" di aplikasi belajar:
 * bilah kemajuan hari ini, perayaan saat target baru tercapai, dan kabar pelindung streak yang baru didapat.
 */
export function DailyGoalNote({ status, className }: { status: XpStatus; className?: string }) {
  const pct = Math.min(100, Math.round((status.dailyXp / Math.max(1, status.goal)) * 100));
  const reached = status.goalReached;
  return (
    <div className={cn("rounded-2xl bg-paper p-3.5", status.reachedNow && "pop-in", className)} role="status">
      <div className="flex items-center gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", reached ? "bg-success-soft text-success" : "bg-sun-soft text-sun")}>
          {reached ? <Check className="size-5" strokeWidth={3} /> : <Target className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("text-sm font-bold", status.reachedNow && "text-success")}>
            {status.reachedNow ? "Target harian tercapai!" : reached ? "Target harian sudah tercapai" : `${status.goal - status.dailyXp} XP lagi menuju target harian`}
          </p>
          <p className="text-[12.5px] text-muted">
            {status.dailyXp} / {status.goal} XP hari ini · streak {status.streak} hari
          </p>
        </div>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-raised">
        <div className={cn("bar-grow h-full rounded-full", reached ? "bg-success" : "bg-sun")} style={{ width: `${Math.max(pct, 3)}%` }} />
      </div>
      {status.freezeEarned && (
        <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-info">
          <Shield className="size-4 shrink-0" /> Streak {status.streak} hari! Kamu dapat 1 pelindung streak.
        </p>
      )}
    </div>
  );
}
