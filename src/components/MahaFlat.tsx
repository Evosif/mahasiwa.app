/**
 * Maskot Maha v7 (redesign 2026-12-18): badan kotak membulat oranye dengan telinga bulat ala beruang, perut krem,
 * tangan & kaki pendek bulat (tangan kiri melambai), topi toga kecil. Dua nada flat: anggota badan & telinga di
 * belakang lebih gelap. Tanpa garis tepi, tanpa gradasi.
 *
 * Wajah minimalis: mata ala moodboard beruang flat (bola putih dominan, pupil lonjong condong ke tengah, kilau
 * "gigitan" di pupil) + mulut senyum garis kecil. TIDAK ada moncong, hidung, atau pipi merona.
 *
 * Riwayat penolakan (jangan diulang): kubah tanpa tangan + mata melotot + mulut bergigi ("creepy, gak imut");
 * mata hitam penuh tanpa putih ("sampah"); mata putih besar + pupil bulat + moncong + pipi merona ("matanya jelek", "hilangin blush"); mata titik dengan
 * kelopak terpotong ala Tao (pemilik minta putihnya lebih dominan).
 *
 * Warna dari token `--maha-*` / `--flat-amber` (globals.css), sama di kedua tema. Kedip lewat opacity kelopak
 * (bukan scaleY, lihat AGENTS.md §11), mati saat animasi dikurangi. Pratinjau semua ukuran: /maskot.
 */

/** Mata (moodboard beruang flat): bola putih besar yang hampir bersentuhan, pupil lonjong tegak condong ke tengah
 * (ke arah hidung), dan kilau berupa "gigitan" putih di sudut kiri atas pupil. */
const EYES = [
  { cx: 84, px: 89 },
  { cx: 120, px: 115 },
];
const EYE_Y = 100;

export function MahaFlat({ className, style, title }: { className?: string; style?: React.CSSProperties; title?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={className} style={style} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect x="112" y="170" width="28" height="34" rx="13" fill="var(--maha-shade)" />
      <rect x="66" y="170" width="28" height="34" rx="13" fill="var(--maha-body)" />
      <path d="M158 122 172 150" stroke="var(--maha-shade)" strokeWidth="24" strokeLinecap="round" />
      {/* telinga */}
      <circle cx="54" cy="62" r="17" fill="var(--maha-body)" />
      <circle cx="54" cy="62" r="8.5" fill="var(--maha-cream)" />
      <circle cx="150" cy="62" r="17" fill="var(--maha-shade)" />
      <circle cx="150" cy="62" r="8.5" fill="var(--maha-cream)" />
      <rect x="38" y="48" width="128" height="134" rx="54" fill="var(--maha-body)" />
      <ellipse cx="102" cy="160" rx="29" ry="18" fill="var(--maha-cream)" />
      <path className="maha-wave" d="M50 120 26 86" stroke="var(--maha-body)" strokeWidth="24" strokeLinecap="round" />
      {/* wajah minimalis */}
      {EYES.map((e) => (
        <g key={e.cx}>
          <ellipse cx={e.cx} cy={EYE_Y} rx="17" ry="18.5" fill="#fff" />
          <ellipse cx={e.px} cy={EYE_Y + 3} rx="7.2" ry="10.5" fill="var(--maha-ink)" />
          <circle cx={e.px - 5.2} cy={EYE_Y - 6.2} r="4.4" fill="#fff" />
        </g>
      ))}
      {/* kelopak: menutup mata sekejap (kedip) */}
      <g className="maha-lids">
        <ellipse cx="84" cy={EYE_Y} rx="18.5" ry="20" fill="var(--maha-body)" />
        <ellipse cx="120" cy={EYE_Y} rx="18.5" ry="20" fill="var(--maha-body)" />
        <path d="M71 102q13 8 26 0M107 102q13 8 26 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <path d="M96 126q6 5.1 12 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
      <g transform="rotate(-8 104 40)">
        <path fill="var(--maha-cap-band)" d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z" />
        <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
        <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M104 36 140 40v16" />
        <rect x="135" y="54" width="10" height="11" rx="3" fill="var(--flat-amber)" />
        <circle cx="104" cy="36" r="4.2" fill="var(--flat-amber)" />
      </g>
    </svg>
  );
}
