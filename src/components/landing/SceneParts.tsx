/**
 * Potongan ilustrasi flat landing page (redesign 2026-12-19, Maha v7): kartu & lembar datar dengan alas "3D" tipis
 * (bahasa visual yang sama dengan tombol & kartu aplikasi), warna dari token `--flat-*` / `--maha-*` (sama di kedua
 * tema; landing selalu terang). Bentuk saja, tanpa teks contoh kecuali label pendek ("PDF", "?", nomor bab).
 * Semua koordinat dalam satuan SVG adegan yang memakainya; `rot` = miring (derajat) di titik tengah kartu.
 */
const PAPER_LINE = "var(--maha-paper-line)";

/** Kartu datar: alas 3D 6 unit di bawahnya, garis tepi tipis untuk kartu putih. */
export function Card({
  x,
  y,
  w,
  h,
  r = 12,
  rot = 0,
  fill = "#fff",
  lip = PAPER_LINE,
  stroke = PAPER_LINE,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  rot?: number;
  fill?: string;
  lip?: string;
  /** "none" untuk kartu berwarna */
  stroke?: string;
  children?: React.ReactNode;
}) {
  return (
    <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y + 6} width={w} height={h} rx={r} fill={lip} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke === "none" ? undefined : stroke} strokeWidth="2.5" />
      <g transform={`translate(${x} ${y})`}>{children}</g>
    </g>
  );
}

/** Baris "tulisan": batang membulat. */
export function Line({ x, y, w, h = 7, rot = 0, fill = PAPER_LINE, opacity }: { x: number; y: number; w: number; h?: number; rot?: number; fill?: string; opacity?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} opacity={opacity} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} />;
}

/** Centang putih (untuk lingkaran/pil berwarna). */
export function Check({ x, y, s = 1, color = "#fff" }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M-5 0.5l3.4 3.4L5.5-4"
      fill="none"
      stroke={color}
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Lembar materi PDF: label merah "PDF", baris tulisan, grafik batang kecil. 104 × 128. */
export function PdfSheet({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <Card x={x} y={y} w={104} h={128} r={12} rot={rot}>
      <rect x="12" y="13" width="38" height="19" rx="7" fill="var(--flat-red)" />
      <text x="31" y="27" textAnchor="middle" fill="#fff" fontSize="11.5" fontWeight="800" className="font-landing">
        PDF
      </text>
      <Line x={12} y={44} w={78} />
      <Line x={12} y={57} w={62} />
      <rect x="12" y="74" width="80" height="40" rx="8" fill="var(--flat-cream)" />
      <rect x="22" y="94" width="10" height="13" rx="2.5" fill="var(--flat-blue)" />
      <rect x="38" y="86" width="10" height="21" rx="2.5" fill="var(--flat-green)" />
      <rect x="54" y="80" width="10" height="27" rx="2.5" fill="var(--flat-amber)" />
      <rect x="70" y="90" width="10" height="17" rx="2.5" fill="var(--flat-orange)" />
    </Card>
  );
}

/** Papan mind map: simpul akar jingga di kiri, tiga cabang berwarna di kanan. 120 × 88. */
export function MindMapCard({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  const node = (nx: number, ny: number, w: number, fill: string, deep: string) => (
    <g>
      <rect x={nx} y={ny + 3} width={w} height={14} rx={7} fill={deep} />
      <rect x={nx} y={ny} width={w} height={14} rx={7} fill={fill} />
    </g>
  );
  return (
    <Card x={x} y={y} w={120} h={88} r={12} rot={rot}>
      <path stroke="var(--flat-blue)" strokeWidth="3" strokeLinecap="round" fill="none" d="M44 44C56 44 54 21 68 21" />
      <path stroke="var(--flat-green)" strokeWidth="3" strokeLinecap="round" fill="none" d="M44 44H68" />
      <path stroke="var(--flat-amber)" strokeWidth="3" strokeLinecap="round" fill="none" d="M44 44C56 44 54 67 68 67" />
      {node(68, 14, 38, "var(--flat-blue)", "var(--flat-blue-deep)")}
      {node(68, 37, 38, "var(--flat-green)", "var(--flat-green-deep)")}
      {node(68, 60, 38, "var(--flat-amber)", "var(--flat-amber-deep)")}
      <rect x="10" y="37" width="36" height="17" rx="8.5" fill="var(--flat-orange-deep)" />
      <rect x="10" y="34" width="36" height="17" rx="8.5" fill="var(--flat-orange)" />
    </Card>
  );
}

/** Sepasang flashcard: kartu kuning bergaris di belakang, kartu biru "?" di depan. ±104 × 110. */
export function FlashPair({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Card x={0} y={10} w={62} h={82} r={11} rot={-12} fill="var(--flat-amber)" lip="var(--flat-amber-deep)" stroke="none">
        <Line x={11} y={16} w={36} h={6} fill="#fff" opacity={0.85} />
        <Line x={11} y={28} w={26} h={6} fill="#fff" opacity={0.85} />
      </Card>
      <Card x={40} y={20} w={62} h={82} r={11} rot={8} fill="var(--flat-blue)" lip="var(--flat-blue-deep)" stroke="none">
        <text x="31" y="54" textAnchor="middle" fill="#fff" fontSize="36" fontWeight="800" className="font-landing">
          ?
        </text>
      </Card>
    </g>
  );
}

/** Kartu soal pilihan ganda: baris soal, tiga pilihan, yang tengah benar (hijau, centang). 116 × 84. */
export function QuizCard({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  const option = (oy: number, on?: boolean) =>
    on ? (
      <g>
        <rect x="11" y={oy + 3} width="94" height="15" rx="7.5" fill="var(--flat-green-deep)" />
        <rect x="11" y={oy} width="94" height="15" rx="7.5" fill="var(--flat-green)" />
        <Check x={22} y={oy + 7.5} s={0.85} />
        <Line x={34} y={oy + 5} w={44} h={5} fill="#fff" opacity={0.9} />
      </g>
    ) : (
      <g>
        <rect x="11" y={oy} width="94" height="15" rx="7.5" fill="#fff" stroke={PAPER_LINE} strokeWidth="2" />
        <Line x={22} y={oy + 5} w={46} h={5} />
      </g>
    );
  return (
    <Card x={x} y={y} w={116} h={84} r={12} rot={rot}>
      <Line x={11} y={10} w={70} h={7} fill="var(--maha-ink)" opacity={0.75} />
      {option(24)}
      {option(43, true)}
      {option(62)}
    </Card>
  );
}

/** Kartu bab (catatan per bab): lencana nomor berwarna + judul + baris tulisan. 132 × 92. */
export function ChapterCard({ x, y, rot = 0, n, color, deep }: { x: number; y: number; rot?: number; n: number; color: string; deep: string }) {
  return (
    <Card x={x} y={y} w={132} h={92} r={13} rot={rot}>
      <circle cx="26" cy="27" r="13" fill={deep} />
      <circle cx="26" cy="25" r="13" fill={color} />
      <text x="26" y="30.5" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="800" className="font-landing">
        {n}
      </text>
      <Line x={46} y={17} w={70} h={8} fill="var(--maha-ink)" opacity={0.75} />
      <Line x={46} y={31} w={48} h={6} />
      <Line x={14} y={52} w={104} h={6} />
      <Line x={14} y={64} w={90} h={6} />
      <Line x={14} y={76} w={60} h={6} />
    </Card>
  );
}
