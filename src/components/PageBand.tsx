import { cn } from "@/lib/utils";
import { MahaBandSide } from "./MahaRig";

/**
 * Kepala halaman berupa pita jingga solid (sama dengan pita Dashboard) + Maha berpose di kanan (redesign 2026-12-18).
 * Pembeda tiap halaman = pose Maha (Mata Kuliah `folder`, Ujian `exam`, Leaderboard `podium`), BUKAN warna pita:
 * pita pastel biru/hijau/kuning ditolak pemilik ("gak suka pewarnaan header selain Dashboard").
 * Tombol aksi di pita = putih `hero-cta` (seperti "Materi Baru" di Dashboard). Satu maskot per layar.
 */
export function PageBand({
  title,
  description,
  pose,
  stats,
  action,
}: {
  title: string;
  description: string;
  pose: "folder" | "exam" | "podium" | "plan";
  /** ringkasan singkat (mis. "3 mata kuliah"), tampil sebagai pil kecil */
  stats?: string[];
  action?: React.ReactNode;
}) {
  return (
    <section className="fade-up relative mb-7 overflow-hidden rounded-[28px] bg-primary text-on-primary sm:min-h-[214px]">
      <div className={cn("relative z-10 pb-6 pl-5 pt-6 sm:pb-8 sm:pl-8 sm:pt-8 sm:pr-[13.5rem] lg:pr-[16rem]", pose === "podium" ? "pr-[8rem]" : pose === "exam" ? "pr-[11rem]" : "pr-[9rem]")}>
        <h1 className="text-[26px] font-bold leading-tight text-white sm:text-[30px]">{title}</h1>
        <p className="mt-1.5 max-w-xl text-[15px] text-white">{description}</p>
        {stats && stats.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {stats.map((s) => (
              <span key={s} className="tabular rounded-full bg-white/15 px-3 py-1 text-[13px] font-bold text-white">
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
