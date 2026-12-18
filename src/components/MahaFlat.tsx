/**
 * Maskot Maha v7 (redesign 2026-12-18): badan kotak membulat oranye (sedikit condong) dengan telinga bulat ala beruang, perut krem,
 * tangan & kaki pendek bulat (tangan kiri melambai), topi toga kecil. Dua nada flat: anggota badan & telinga di
 * belakang lebih gelap. Tanpa garis tepi, tanpa gradasi.
 *
 * Wajah minimalis: mata ala moodboard beruang flat (bola putih dominan, pupil lonjong condong ke tengah,
 * kilau "gigitan" putih di pupil) + mulut senyum garis kecil. TIDAK ada moncong, hidung, atau pipi merona.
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
export const EYES = [
  { cx: 84, px: 89 },
  { cx: 120, px: 115 },
];
export const EYE_Y = 100;

/** Tabung melengkung & meruncing (lengan/kaki): kurva kuadrat p0 → p1 → p2, tebal w0 di pangkal ke w2 di ujung,
 * kedua ujung bulat. Dihitung sekali saat modul dimuat. */
type Pt = [number, number];
function limb(p0: Pt, p1: Pt, p2: Pt, w0: number, w2: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(dx, dy);
    const w = (w0 + (w2 - w0) * t) / 2;
    left.push([x - (dy / len) * w, y + (dx / len) * w]);
    right.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  const d = `M${[...left, ...right.reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  // kotak pembatas (outline + kedua ujung bulat) untuk menaruh titik putar animasi tepat di pangkal (bahu)
  const xs = [...left, ...right].map((q) => q[0]).concat(p0[0] - w0 / 2, p0[0] + w0 / 2, p2[0] - w2 / 2, p2[0] + w2 / 2);
  const ys = [...left, ...right].map((q) => q[1]).concat(p0[1] - w0 / 2, p0[1] + w0 / 2, p2[1] - w2 / 2, p2[1] + w2 / 2);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pivot = `${(((p0[0] - minX) / (maxX - minX)) * 100).toFixed(1)}% ${(((p0[1] - minY) / (maxY - minY)) * 100).toFixed(1)}%`;
  return {
    d,
    pivot,
    start: { cx: p0[0], cy: p0[1], r: w0 / 2 },
    end: { cx: p2[0], cy: p2[1], r: w2 / 2 },
  };
}

export function Limb({
  shape,
  fill,
}: {
  shape: ReturnType<typeof limb>;
  fill: string;
}) {
  return (
    <>
      <path d={shape.d} fill={fill} />
      <circle {...shape.start} fill={fill} />
      <circle {...shape.end} fill={fill} />
    </>
  );
}

/** Kotak membulat dengan radius sudut berbeda-beda (sudut kuadratik = lebih "squircle"). */
function softRect(
  x: number,
  y: number,
  w: number,
  h: number,
  [tl, tr, br, bl]: [number, number, number, number],
) {
  return `M${x + tl} ${y}H${x + w - tr}Q${x + w} ${y} ${x + w} ${y + tr}V${y + h - br}Q${x + w} ${y + h} ${x + w - br} ${y + h}H${x + bl}Q${x} ${y + h} ${x} ${y + h - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`;
}

// Bentuk dibuat sedikit "terdistorsi" ala referensi beruang flat: badan kotak membulat dengan sudut tak seragam &
// sedikit condong (skew), lengan melengkung seperti pisang & meruncing, kaki kacang pendek yang agak mengangkang,
// telinga oval miring ke luar, seluruh badan miring sedikit. Wajah TIDAK ikut condong.
export const BODY_PATH = softRect(38, 49, 128, 134, [48, 54, 42, 46]);
const ARM_WAVE = limb([54, 126], [31, 121], [24, 89], 28, 24);
// Close-up: tangan diangkat lebih tinggi supaya tapaknya melambai tepat di samping wajah
export const ARM_WAVE_CLOSE = limb([52, 128], [24, 120], [20, 78], 28, 25);

/** full = seluruh badan; closeup = kepala sampai dada (Dashboard, muncul dari tepi bawah pita). */
export const VIEW = { full: "0 0 200 220", closeup: "0 12 196 158" } as const;
export const ARM_REST = limb([150, 128], [171, 134], [170, 158], 27, 23);
export const LEG_FRONT = limb([86, 172], [82, 183], [76, 192], 26, 23);
export const LEG_BACK = limb([120, 172], [124, 183], [130, 192], 26, 23);

export function MahaFlat({
  className,
  style,
  title,
  crop = "full",
}: {
  crop?: keyof typeof VIEW;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}) {
  const waveArm = crop === "closeup" ? ARM_WAVE_CLOSE : ARM_WAVE;
  return (
    <svg
      viewBox={VIEW[crop]}
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g transform="rotate(-4 102 200)">
        <Limb shape={ARM_REST} fill="var(--maha-shade)" />
        <Limb shape={LEG_BACK} fill="var(--maha-shade)" />
        <Limb shape={LEG_FRONT} fill="var(--maha-body)" />
        {/* telinga */}
        <g transform="rotate(-14 56 64)">
          <ellipse cx="56" cy="64" rx="16" ry="17" fill="var(--maha-body)" />
          <ellipse cx="56" cy="64" rx="7.6" ry="8.6" fill="var(--maha-cream)" />
        </g>
        <g transform="rotate(16 149 61)">
          <ellipse cx="149" cy="61" rx="15" ry="16" fill="var(--maha-shade)" />
          <ellipse
            cx="149"
            cy="61"
            rx="7.2"
            ry="8.2"
            fill="var(--maha-cream)"
          />
        </g>
        <path
          d={BODY_PATH}
          transform="translate(102 116) skewX(-6) translate(-102 -116)"
          fill="var(--maha-body)"
        />
        <ellipse
          cx="103"
          cy="160"
          rx="30"
          ry="18"
          transform="rotate(-3 103 160)"
          fill="var(--maha-cream)"
        />
        {/* lambaian: berputar di bahu (transform-box fill-box + titik putar dari kotak pembatas lengan) */}
        <g className="maha-wave" style={{ transformOrigin: waveArm.pivot }}>
          <Limb shape={waveArm} fill="var(--maha-body)" />
        </g>
        {/* wajah minimalis */}
        {EYES.map((e) => (
          <g key={e.cx}>
            <ellipse cx={e.cx} cy={EYE_Y} rx="17" ry="18.5" fill="#fff" />
            <ellipse
              cx={e.px}
              cy={EYE_Y + 3}
              rx="7.2"
              ry="10.5"
              fill="var(--maha-ink)"
            />
            <circle cx={e.px - 5.2} cy={EYE_Y - 6.2} r="4.4" fill="#fff" />
          </g>
        ))}
        {/* kelopak: menutup mata sekejap (kedip) */}
        <g className="maha-lids">
          <ellipse
            cx="84"
            cy={EYE_Y}
            rx="18.5"
            ry="20"
            fill="var(--maha-body)"
          />
          <ellipse
            cx="120"
            cy={EYE_Y}
            rx="18.5"
            ry="20"
            fill="var(--maha-body)"
          />
          <path
            d="M71 102q13 8 26 0M107 102q13 8 26 0"
            fill="none"
            stroke="var(--maha-ink)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M96 126q6 5.1 12 0"
          fill="none"
          stroke="var(--maha-ink)"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <g transform="rotate(-8 104 40)">
          <path
            fill="var(--maha-cap-band)"
            d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z"
          />
          <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
          <path
            fill="none"
            stroke="var(--flat-amber)"
            strokeWidth="3.4"
            strokeLinecap="round"
            d="M104 36 140 40v16"
          />
          <rect
            x="135"
            y="54"
            width="10"
            height="11"
            rx="3"
            fill="var(--flat-amber)"
          />
          <circle cx="104" cy="36" r="4.2" fill="var(--flat-amber)" />
        </g>
      </g>
    </svg>
  );
}
