/**
 * Maskot Maha v7 (redesign 2026-12-18): badan kotak membulat oranye dengan telinga bulat ala beruang, perut krem,
 * tangan & kaki pendek bulat (tangan kiri melambai), topi toga kecil. Dua nada flat: anggota badan & telinga di
 * belakang lebih gelap. Tanpa garis tepi, tanpa gradasi.
 *
 * Wajah minimalis (moodboard maskot "Tao"): dua titik mata gelap yang atasnya terpotong kelopak landai
 * (menurun ke luar = ramah, bukan jutek) + kilau putih kecil, dan mulut senyum garis kecil. TIDAK ada moncong,
 * hidung, atau pipi merona.
 *
 * Riwayat penolakan (jangan diulang): kubah tanpa tangan + mata melotot + mulut bergigi ("creepy, gak imut");
 * mata hitam penuh tanpa putih ("sampah"); mata putih besar + moncong + pipi merona ("matanya jelek").
 *
 * Warna dari token `--maha-*` / `--flat-amber` (globals.css), sama di kedua tema. Kedip lewat opacity kelopak
 * (bukan scaleY, lihat AGENTS.md §11), mati saat animasi dikurangi. Pratinjau semua ukuran: /maskot.
 */

const EYE_R = 9.5;
const EYE_CUT = 3.2; // seberapa tinggi potongan kelopak di atas pusat mata
const EYE_TILT = 1.6; // kelopak menurun ke sisi luar

/** Lingkaran mata yang atasnya dipotong garis kelopak miring; side -1 = mata kiri, 1 = kanan. */
function eyePath(cx: number, cy: number, side: -1 | 1) {
  const m = (2 * EYE_TILT * side) / (2 * EYE_R + 8); // kemiringan garis kelopak
  // titik potong garis y = cy - CUT + m·u dengan lingkaran (u = x - cx)
  const a = 1 + m * m;
  const b = -2 * m * EYE_CUT;
  const c = EYE_CUT * EYE_CUT - EYE_R * EYE_R;
  const d = Math.sqrt(b * b - 4 * a * c);
  const [u1, u2] = [(-b - d) / (2 * a), (-b + d) / (2 * a)];
  const pt = (u: number) => `${(cx + u).toFixed(2)} ${(cy - EYE_CUT + m * u).toFixed(2)}`;
  return `M${pt(u1)}L${pt(u2)}A${EYE_R} ${EYE_R} 0 1 1 ${pt(u1)}Z`;
}

const EYES = [
  { cx: 89, cy: 102, d: eyePath(89, 102, -1) },
  { cx: 117, cy: 102, d: eyePath(117, 102, 1) },
];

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
          <path d={e.d} fill="var(--maha-ink)" />
          <circle cx={e.cx + EYE_R * 0.38} cy={e.cy + EYE_R * 0.2} r={EYE_R * 0.26} fill="#fff" />
        </g>
      ))}
      {/* kelopak: menutup mata sekejap (kedip) */}
      <g className="maha-lids">
        <circle cx="89" cy="102" r="12" fill="var(--maha-body)" />
        <circle cx="117" cy="102" r="12" fill="var(--maha-body)" />
        <path d="M80 102q9 6 18 0M108 102q9 6 18 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <path d="M97 120q6 5.1 12 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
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
