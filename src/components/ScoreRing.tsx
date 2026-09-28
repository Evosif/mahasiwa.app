/** Cincin nilai 0–100: hijau ≥ 80, kuning ≥ 60, merah di bawahnya (dipakai penilaian AI: Jelaskan Balik, Prediksi Soal). */
export function ScoreRing({ score, size = 68 }: { score: number; size?: number }) {
  const tone = score >= 80 ? "var(--success)" : score >= 60 ? "var(--sun)" : "var(--danger)";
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
      <span className="text-lg font-bold tabular-nums">{score}</span>
    </div>
  );
}
