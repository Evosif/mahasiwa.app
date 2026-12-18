import { cn } from "@/lib/utils";

const DAY = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const dayName = (d: string) => DAY[new Date(d + "T00:00:00Z").getUTCDay()];
const fullDate = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/**
 * XP 7 hari terakhir (satu seri): batang per hari + garis putus-putus target harian. Tanpa legenda (satu seri),
 * angka hanya untuk hari ini (label selektif); nilai tiap hari ada di tooltip saat disorot/difokus dan di tabel
 * untuk pembaca layar. Warna dari token (`--primary-solid` batang, `--muted` garis target).
 */
export function WeekXpChart({ days, goal, today }: { days: { date: string; xp: number }[]; goal: number; today: string }) {
  const max = Math.max(goal * 1.2, ...days.map((d) => d.xp), 1);
  const goalPct = (goal / max) * 100;
  const total = days.reduce((a, d) => a + d.xp, 0);
  const hit = days.filter((d) => d.xp >= goal).length;

  return (
    <section className="rounded-3xl border-2 border-line bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 className="text-lg font-bold">XP 7 hari terakhir</h2>
        <p className="text-sm text-muted">
          <b className="text-ink">{total}</b> XP · target tercapai <b className="text-ink">{hit}</b> dari 7 hari
        </p>
      </div>

      <div className="relative mt-6 h-40">
        {/* Garis target harian */}
        <div className="absolute inset-x-0 border-t-2 border-dashed border-muted/50" style={{ bottom: `${goalPct}%` }}>
          <span className="absolute -top-[22px] right-0 rounded bg-card px-1 text-[11.5px] font-semibold text-muted">Target {goal} XP</span>
        </div>
        <div className="absolute inset-0 grid grid-cols-7 items-end gap-[2px] border-b-2 border-line" aria-hidden>
          {days.map((d, i) => {
            const now = d.date === today;
            return (
              <div key={d.date} className="group relative flex h-full items-end justify-center">
                <div
                  className={cn("bar-rise w-[46%] max-w-10 rounded-t-[4px] transition-opacity", !now && "opacity-70 group-hover:opacity-100")}
                  style={{ height: d.xp ? `${Math.max((d.xp / max) * 100, 3)}%` : 0, backgroundColor: d.xp ? "var(--primary-solid)" : undefined }}
                />
                {now && d.xp > 0 && (
                  <span className="absolute text-[12px] font-bold tabular-nums text-ink" style={{ bottom: `calc(${Math.max((d.xp / max) * 100, 3)}% + 4px)` }}>
                    {d.xp}
                  </span>
                )}
                {/* Tooltip (kolom pertama/terakhir rata tepi supaya tidak keluar kartu) */}
                <span
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg border-2 border-line bg-card px-2.5 py-1.5 text-[12px] shadow-sm group-hover:block",
                    i === 0 ? "left-0" : i === days.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  <span className="block font-semibold capitalize">{fullDate(d.date)}</span>
                  <span className="text-muted">
                    {d.xp} XP{d.xp >= goal ? " · target tercapai" : ""}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs" aria-hidden>
        {days.map((d) => (
          <span key={d.date} className={d.date === today ? "font-bold text-ink" : "text-muted"}>
            {d.date === today ? "Hari ini" : dayName(d.date)}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>XP 7 hari terakhir, target harian {goal} XP</caption>
        <thead>
          <tr>
            <th scope="col">Tanggal</th>
            <th scope="col">XP</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{fullDate(d.date)}</td>
              <td>{d.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
