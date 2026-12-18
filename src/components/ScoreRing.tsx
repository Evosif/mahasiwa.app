import { cn } from "@/lib/utils";

/** Cincin nilai 0–100: hijau ≥ 80, kuning ≥ 60, merah di bawahnya (penilaian AI: Jelaskan Balik, Prediksi Soal; hasil kuis).
 *  `label` mengganti angka di tengah (mis. "3/5" di hasil kuis); `color` (token CSS) mengganti warna otomatis, mis. untuk
 *  kemajuan target harian yang tidak boleh tampil merah. */
export function ScoreRing({ score, size = 68, label, color }: { score: number; size?: number; label?: string; color?: string }) {
  const tone = color ?? (score >= 80 ? "var(--success)" : score >= 60 ? "var(--sun)" : "var(--danger)");
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--raised)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(Math.max(score, 0), 100) / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className={cn("font-bold tabular-nums", label ? "text-[15px]" : "text-lg")}>{label ?? score}</span>
    </div>
  );
}
