import { cn } from "@/lib/utils";
import { MahaBandSide } from "./MahaRig";

const TONE = { blue: "bg-band-blue", green: "bg-band-green", yellow: "bg-band-yellow" } as const;

/**
 * Kepala halaman berupa pita pastel + Maha berpose di kanan (redesign 2026-12-18, moodboard: kepala berwarna ala
 * aplikasi belajar). Dashboard memakai pita jingga sendiri; halaman lain memakai ini dengan warna & pose masing-masing:
 * Mata Kuliah = biru + `folder`, Ujian = hijau + `exam`, Leaderboard = kuning + `podium`. Satu maskot per layar: jangan taruh maskot lain di halaman ini.
 */
export function PageBand({
  title,
  description,
  tone,
  pose,
  stats,
  action,
}: {
  title: string;
  description: string;
  tone: keyof typeof TONE;
  pose: "folder" | "exam" | "podium";
  /** ringkasan singkat (mis. "3 mata kuliah"), tampil sebagai pil kecil */
  stats?: string[];
  action?: React.ReactNode;
}) {
  return (
    <section className={cn("fade-up relative mb-7 overflow-hidden rounded-[28px] sm:min-h-[214px]", TONE[tone])}>
      <div className="relative z-10 px-5 pb-6 pt-6 pr-[8rem] sm:px-8 sm:pb-8 sm:pt-8 sm:pr-[13.5rem] lg:pr-[16rem]">
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        <p className="mt-1.5 max-w-xl text-[15px] text-ink/80">{description}</p>
        {stats && stats.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {stats.map((s) => (
              <span key={s} className="tabular rounded-full bg-card/75 px-3 py-1 text-[13px] font-bold">
                {s}
              </span>
            ))}
          </div>
        )}
        {action && <div className="mt-5">{action}</div>}
      </div>
      <MahaBandSide pose={pose} />
    </section>
  );
}
