import { Mascot, type MascotPose } from "@/components/Mascot";
import { cn } from "@/lib/utils";

/* Ilustrasi landing page (src/app/page.tsx), gaya Duolingo: maskot + benda belajar datar (lembar materi, kartu, panel
   soal) dalam satu adegan per bagian. Bukan tiruan tampilan aplikasi: tanpa teks contoh, hanya bentuk. Warnanya palet
   gambar maskot (bukan token), jadi sama di tema terang & gelap; lembar putih bertepi abu supaya terbaca di latar putih.
   Benda-bendanya diam; yang bergerak hanya maskot (gerak diam posenya). Isi tiap adegan mengisi lebar kotaknya (sisa
   ±20–35px di kiri & kanan) supaya ilustrasi yang ditempel ke tepi kolom tidak terlihat menjorok ke tengah. */

const LINE = "#CBD5E1";
const DARK = "#334155";

/** Lembar/kartu datar dengan alas "3D" di bawahnya (bahasa visual yang sama dengan tombol dan kartu aplikasi). */
function Tile({
  x,
  y,
  w,
  h,
  r = 12,
  rot = 0,
  fill = "#fff",
  edge = LINE,
  line = LINE,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  rot?: number;
  fill?: string;
  edge?: string;
  /** Warna garis tepi; "none" untuk kartu berwarna */
  line?: string;
  children?: React.ReactNode;
}) {
  return (
    <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y + 6} width={w} height={h} rx={r} fill={edge} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={line === "none" ? undefined : line} strokeWidth="2.5" />
      <g transform={`translate(${x} ${y})`}>{children}</g>
    </g>
  );
}

/** Baris "tulisan": batang membulat. */
function Bar({ x, y, w, h = 7, fill = LINE, opacity }: { x: number; y: number; w: number; h?: number; fill?: string; opacity?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} fillOpacity={opacity} />;
}

function Tick({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path stroke="#fff" strokeWidth={2 * s} strokeLinecap="round" strokeLinejoin="round" d={`M${x - 3.6 * s} ${y + 0.2 * s}l${2.4 * s} ${2.4 * s} ${4.6 * s}-${5 * s}`} />;
}

/** Lembar PDF: label merah, baris tulisan, dan satu gambar grafik. */
function PdfPage({ x, y, rot, small }: { x: number; y: number; rot: number; small?: boolean }) {
  if (small) {
    return (
      <Tile x={x} y={y} w={64} h={80} r={9} rot={rot}>
        <rect x="9" y="9" width="28" height="13" rx="4.5" fill="#EF4444" />
        <Bar x={9} y={31} w={46} h={5} />
        <Bar x={9} y={42} w={46} h={5} />
        <Bar x={9} y={53} w={30} h={5} />
      </Tile>
    );
  }
  return (
    <Tile x={x} y={y} w={128} h={164} rot={rot}>
      <rect x="14" y="14" width="48" height="22" rx="7" fill="#EF4444" />
      <text x="38" y="30" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="700" className="font-display">
        PDF
      </text>
      <Bar x={14} y={50} w={100} />
      <Bar x={14} y={66} w={100} />
      <Bar x={14} y={82} w={68} />
      <rect x="14" y="102" width="100" height="46" rx="10" fill="#DBEAFE" />
      <rect x="27" y="126" width="12" height="14" rx="3" fill="#60A5FA" />
      <rect x="47" y="116" width="12" height="24" rx="3" fill="#60A5FA" />
      <rect x="67" y="122" width="12" height="18" rx="3" fill="#60A5FA" />
      <rect x="87" y="110" width="12" height="30" rx="3" fill="#3B82F6" />
    </Tile>
  );
}

/** Simpul mind map: pil berwarna dengan alas lebih gelap (seperti simpul peta di aplikasi). */
function MapNode({ x, y, w, h, fill, edge }: { x: number; y: number; w: number; h: number; fill: string; edge: string }) {
  return (
    <>
      <rect x={x} y={y + 4} width={w} height={h} rx={h / 2} fill={edge} />
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />
      <Bar x={x + w * 0.24} y={y + h / 2 - 3} w={w * 0.52} h={6} fill="#fff" opacity={0.9} />
    </>
  );
}
/** Cabang peta (biru, hijau, kuning): posisi cabang dan daun-daunnya di dalam papan. */
const MAP = [
  { y: 24, fill: "#60A5FA", edge: "#3B82F6", light: "#BFDBFE", soft: "#93C5FD", leaves: [12, 42] },
  { y: 100, fill: "#4ADE80", edge: "#22C55E", light: "#BBF7D0", soft: "#86EFAC", leaves: [103] },
  { y: 176, fill: "#FACC15", edge: "#EAB308", light: "#FDE68A", soft: "#FCD34D", leaves: [164, 194] },
];

type Scene = {
  w: number;
  h: number;
  /** Kotak maskot dalam satuan adegan (viewBox maskot 64×64) */
  mascot: { pose: MascotPose; x: number; y: number; w: number };
  /** Benda di belakang maskot */
  back?: React.ReactNode;
  /** Benda di depan maskot */
  front?: React.ReactNode;
};

export const ART = {
  // Hero: maskot duduk membaca di tengah; kiri = materi yang diunggah (PDF, slide), kanan = hasilnya (kartu, soal)
  hero: {
    w: 480,
    h: 400,
    mascot: { pose: "sit", x: 108, y: 96, w: 264 },
    back: (
      <>
        <PdfPage x={30} y={54} rot={-10} />
        <Tile x={322} y={62} w={136} h={100} rot={8}>
          <Bar x={14} y={15} w={72} h={10} fill="#FACC15" />
          <circle cx="18" cy="45" r="3.5" fill="#FB923C" />
          <Bar x={28} y={41.5} w={46} />
          <circle cx="18" cy="62" r="3.5" fill="#FB923C" />
          <Bar x={28} y={58.5} w={36} />
          <circle cx="18" cy="79" r="3.5" fill="#FB923C" />
          <Bar x={28} y={75.5} w={42} />
          <circle cx="104" cy="60" r="20" fill="#FDE68A" />
          <path fill="#FB923C" d="M104 60V40a20 20 0 0 1 19 26.2Z" />
        </Tile>
      </>
    ),
    front: (
      <>
        <Tile x={34} y={258} w={78} h={100} rot={-13} fill="#FDE68A" edge="#EAB308" line="none">
          <Bar x={14} y={18} w={50} fill="#fff" opacity={0.8} />
          <Bar x={14} y={34} w={34} fill="#fff" opacity={0.8} />
        </Tile>
        <Tile x={86} y={270} w={78} h={100} rot={5} fill="#BFDBFE" edge="#60A5FA" line="none">
          <text x="39" y="66" textAnchor="middle" fill="#3B82F6" fontSize="46" fontWeight="700" className="font-display">
            ?
          </text>
        </Tile>
        <Tile x={352} y={214} w={112} h={112} rot={6}>
          {[0, 1, 2].map((i) => {
            const y = 14 + i * 30;
            const ok = i === 1;
            return (
              <g key={i}>
                <rect x="10" y={y} width="92" height="24" rx="9" fill={ok ? "#DCFCE7" : "#F1F5F9"} />
                <circle cx="24" cy={y + 12} r="7" fill={ok ? "#22C55E" : LINE} />
                {ok && <Tick x={24} y={y + 12} s={0.8} />}
                <Bar x={38} y={y + 8.5} w={ok ? 44 : i ? 38 : 52} fill={ok ? "#86EFAC" : LINE} />
              </g>
            );
          })}
        </Tile>
      </>
    ),
  },

  // Catatan: materi masuk (PDF & foto kecil di kiri atas), maskot mengetik, catatan bab yang rapi di kanan
  notes: {
    w: 440,
    h: 360,
    mascot: { pose: "laptop", x: 14, y: 112, w: 236 },
    back: (
      <>
        <Tile x={86} y={16} w={76} h={60} r={9} rot={8} fill="#DBEAFE" edge="#93C5FD" line="none">
          <circle cx="56" cy="19" r="7.5" fill="#FACC15" />
          <path fill="#60A5FA" d="M0 51 22 26l15 15 10-9 29 28H9a9 9 0 0 1-9-9Z" />
        </Tile>
        <PdfPage small x={26} y={30} rot={-12} />
        <Tile x={196} y={22} w={216} h={292} rot={4}>
          <rect x="18" y="18" width="56" height="18" rx="9" fill="#FFEDD5" />
          <Bar x={27} y={23.5} w={38} fill="#FB923C" />
          <Bar x={18} y={50} w={142} h={12} fill={DARK} />
          <Bar x={18} y={78} w={180} />
          <Bar x={18} y={94} w={180} />
          <Bar x={18} y={110} w={118} />
          <rect x="18" y="130" width="180" height="40" rx="10" fill="#F1F5F9" />
          <Bar x={64} y={146} w={88} h={8} fill="#94A3B8" />
          <rect x="18" y="182" width="180" height="58" rx="12" fill="#FFEDD5" />
          <circle cx="42" cy="211" r="11" fill="#FB923C" />
          <circle cx="42" cy="209" r="4.4" fill="#fff" />
          <rect x="39.8" y="212.6" width="4.4" height="3.6" rx="1" fill="#fff" />
          <Bar x={62} y={200} w={122} fill="#FDBA74" />
          <Bar x={62} y={215} w={86} fill="#FDBA74" />
          <Bar x={18} y={254} w={180} />
          <Bar x={18} y={270} w={136} />
        </Tile>
      </>
    ),
  },

  // Belajar aktif: panel kuis (jawaban benar hijau) + kartu, maskot mengedip sambil memegang kipas kartu
  active: {
    w: 440,
    h: 360,
    mascot: { pose: "cards", x: 188, y: 112, w: 236 },
    back: (
      <Tile x={20} y={26} w={232} h={262} rot={-4}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bar key={i} x={18 + i * 33} y={18} w={28} fill={i < 2 ? "#22C55E" : i === 2 ? "#FB923C" : "#E2E8F0"} />
        ))}
        <Bar x={18} y={42} w={170} h={11} fill={DARK} />
        <Bar x={18} y={60} w={110} h={11} fill={DARK} />
        {[0, 1, 2].map((i) => {
          const y = 88 + i * 52;
          const ok = i === 1;
          return (
            <g key={i}>
              <rect x="16" y={y} width="200" height="42" rx="13" fill={ok ? "#DCFCE7" : "#fff"} stroke={ok ? "#22C55E" : LINE} strokeWidth="2.5" />
              <circle cx="39" cy={y + 21} r="10.5" fill={ok ? "#22C55E" : "#E2E8F0"} />
              {ok && <Tick x={39} y={y + 21} s={1.15} />}
              <Bar x={60} y={y + 17} w={ok ? 96 : i ? 78 : 112} h={8} fill={ok ? "#4ADE80" : LINE} />
            </g>
          );
        })}
      </Tile>
    ),
  },

  // Siap ujian: tumpukan lembar soal lama dengan satu soal ditandai sasaran, maskot memamerkan lembar A+
  exam: {
    w: 440,
    h: 360,
    mascot: { pose: "present", x: -18, y: 112, w: 236 },
    back: (
      <>
        <Tile x={192} y={40} w={196} h={252} rot={9} fill="#F1F5F9" />
        <Tile x={180} y={32} w={196} h={252} rot={-2}>
          <Bar x={18} y={20} w={76} h={12} fill={DARK} />
          <rect x="130" y="17" width="48" height="18" rx="9" fill="#FEF3C7" />
          <Bar x={139} y={22.5} w={30} fill="#EAB308" />
          <rect x="10" y="50" width="176" height="52" rx="13" fill="#FFEDD5" />
          {[0, 1, 2].map((i) => {
            const y = 58 + i * 60;
            return (
              <g key={i}>
                <circle cx="31" cy={y + 18} r="11" fill={i ? LINE : "#FB923C"} />
                <Bar x={52} y={y + 8} w={i === 2 ? 58 : 120} h={8} fill={i ? LINE : "#FDBA74"} />
                <Bar x={52} y={y + 24} w={i === 2 ? 42 : i ? 120 : 84} h={8} fill={i ? LINE : "#FDBA74"} />
              </g>
            );
          })}
          <circle cx="150" cy="208" r="30" fill="#F97316" />
          <circle cx="150" cy="208" r="21" fill="#fff" />
          <circle cx="150" cy="208" r="12" fill="#F97316" />
          <circle cx="150" cy="208" r="4" fill="#fff" />
        </Tile>
      </>
    ),
  },

  // Banyak cara belajar: papan mind map + panel tanya-jawab kecil, maskot mengangkat tangan mau bertanya
  many: {
    w: 440,
    h: 360,
    mascot: { pose: "raise", x: 8, y: 112, w: 236 },
    back: (
      <>
        <Tile x={22} y={24} w={140} h={84} r={14} rot={-6}>
          <rect x="54" y="12" width="74" height="22" rx="11" fill="#FFEDD5" />
          <Bar x={64} y={19.5} w={54} fill="#FB923C" />
          <circle cx="23" cy="57" r="10" fill="#FB923C" />
          <circle cx="19.6" cy="55.6" r="1.7" fill="#1C263A" />
          <circle cx="26.4" cy="55.6" r="1.7" fill="#1C263A" />
          <Bar x={40} y={47} w={86} />
          <Bar x={40} y={61} w={58} />
        </Tile>
        <Tile x={186} y={26} w={236} h={226} rot={3}>
          {MAP.map((b) => (
            <g key={b.y}>
              <path stroke={b.edge} strokeWidth="3.5" strokeLinecap="round" d={`M80 113C100 113 92 ${b.y + 13} 112 ${b.y + 13}`} />
              {b.leaves.map((ly) => (
                <g key={ly}>
                  <path stroke={b.soft} strokeWidth="2.5" strokeLinecap="round" d={`M170 ${b.y + 13}C179 ${b.y + 13} 177 ${ly + 10} 186 ${ly + 10}`} />
                  <MapNode x={186} y={ly} w={38} h={20} fill={b.light} edge={b.soft} />
                </g>
              ))}
              <MapNode x={112} y={b.y} w={58} h={26} fill={b.fill} edge={b.edge} />
            </g>
          ))}
          <MapNode x={14} y={96} w={66} h={34} fill="#F97316" edge="#C2410C" />
        </Tile>
      </>
    ),
  },

  // Personal: tiga pilihan seperti saat kenalan (yang tengah terpilih), maskot mencatat di papan klip
  personal: {
    w: 440,
    h: 360,
    mascot: { pose: "note", x: 222, y: 112, w: 236 },
    back: (
      <>
        {[
          { x: 40, y: 46, rot: -3, dot: "#60A5FA" },
          { x: 52, y: 122, rot: 2, dot: "#FB923C", on: true },
          { x: 40, y: 198, rot: -2, dot: "#4ADE80" },
        ].map((t, i) => (
          <Tile key={i} x={t.x} y={t.y} w={210} h={58} r={16} rot={t.rot} fill={t.on ? "#FFEDD5" : "#fff"} edge={t.on ? "#F97316" : LINE} line={t.on ? "#F97316" : LINE}>
            <circle cx="30" cy="29" r="16" fill={t.dot} />
            {i === 0 && <path stroke="#fff" strokeWidth="4" strokeLinecap="round" d="M30 21.5v15M22.5 29h15" />}
            {i === 1 && <path stroke="#fff" strokeWidth="4" strokeLinecap="round" d="M23 34v-5M30 34V22M37 34v-8" />}
            {i === 2 && <path stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" d="M26 23l-5.5 6 5.5 6M34 23l5.5 6-5.5 6" />}
            <Bar x={56} y={24.5} w={t.on ? 84 : i ? 70 : 96} h={9} fill={t.on ? "#EA580C" : "#94A3B8"} />
            {t.on && (
              <>
                <circle cx="182" cy="29" r="11" fill="#F97316" />
                <Tick x={182} y={29} s={1.15} />
              </>
            )}
          </Tile>
        ))}
      </>
    ),
  },
} satisfies Record<string, Scene>;

export type ArtName = keyof typeof ART;

export function Art({ name, className }: { name: ArtName; className?: string }) {
  const s: Scene = ART[name];
  const layer = "absolute inset-0 size-full overflow-visible";
  return (
    <div aria-hidden className={cn("relative mx-auto w-full select-none", className)} style={{ aspectRatio: `${s.w} / ${s.h}` }}>
      {s.back && (
        <svg viewBox={`0 0 ${s.w} ${s.h}`} fill="none" className={layer}>
          {s.back}
        </svg>
      )}
      <div className="absolute" style={{ left: `${(s.mascot.x / s.w) * 100}%`, top: `${(s.mascot.y / s.h) * 100}%`, width: `${(s.mascot.w / s.w) * 100}%` }}>
        <Mascot pose={s.mascot.pose} size="fill" />
      </div>
      {s.front && (
        <svg viewBox={`0 0 ${s.w} ${s.h}`} fill="none" className={layer}>
          {s.front}
        </svg>
      )}
    </div>
  );
}

/* ---------- Lencana jenis materi (pita di bawah hero) ---------- */

export type FormatKind = "pdf" | "word" | "ppt" | "foto" | "youtube" | "teks";

const letter = { textAnchor: "middle", fill: "#fff", fontWeight: 700, className: "font-display" } as const;
// Warna ubin tiap jenis: [muka, alas]. Lembar putih (pdf, teks) bertepi abu seperti lembar di ilustrasi.
const BADGE: Record<FormatKind, [string, string]> = {
  pdf: ["#fff", LINE],
  word: ["#3B82F6", "#1D4ED8"],
  ppt: ["#F97316", "#C2410C"],
  foto: ["#DBEAFE", "#93C5FD"],
  youtube: ["#EF4444", "#B91C1C"],
  teks: ["#fff", LINE],
};

/**
 * Lencana datar berwarna penuh, segaya dengan ilustrasi (ubin ber-alas "3D"), sama di tema terang & gelap.
 * Bentuk buatan sendiri (huruf, lembar, tombol putar), bukan logo resmi aplikasi mana pun. Menggantikan ikon garis
 * dalam kotak redup yang dinilai pemilik "aneh" (PDF dan Word hampir kembar, tenggelam di mode gelap).
 */
export function FormatBadge({ kind, className }: { kind: FormatKind; className?: string }) {
  const [face, edge] = BADGE[kind];
  const sheet = face === "#fff";
  return (
    <svg viewBox="0 0 32 34" fill="none" aria-hidden className={cn("shrink-0", className)}>
      <rect x={sheet ? 0.75 : 0} y="3" width={sheet ? 30.5 : 32} height="31" rx="8" fill={edge} />
      {sheet ? <rect x="0.75" y="0.75" width="30.5" height="29.5" rx="7.25" fill={face} stroke={edge} strokeWidth="1.5" /> : <rect width="32" height="31" rx="8" fill={face} />}
      {kind === "pdf" && (
        <>
          <rect x="4" y="9.5" width="24" height="12.5" rx="4" fill="#EF4444" />
          <text x="16" y="19" fontSize="8.6" {...letter}>
            PDF
          </text>
        </>
      )}
      {kind === "word" && (
        <text x="16" y="22" fontSize="18.5" {...letter}>
          W
        </text>
      )}
      {kind === "ppt" && (
        <text x="16.4" y="22" fontSize="18.5" {...letter}>
          P
        </text>
      )}
      {kind === "foto" && (
        <>
          <circle cx="22.4" cy="9.6" r="3.7" fill="#FACC15" />
          <path fill="#60A5FA" d="M0 23 10 13l7 7.5 4.5-4.5 10.1 9.5A8 8 0 0 1 24 31H8a8 8 0 0 1-8-8Z" />
        </>
      )}
      {kind === "youtube" && <path fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" d="M13 10.2v10.6l9-5.3Z" />}
      {kind === "teks" && (
        <>
          <Bar x={7.5} y={8} w={17} h={3.2} fill="#94A3B8" />
          <Bar x={7.5} y={13.9} w={17} h={3.2} fill="#94A3B8" />
          <Bar x={7.5} y={19.8} w={10.5} h={3.2} fill="#94A3B8" />
        </>
      )}
    </svg>
  );
}

/* ---------- Penutup: cekungan di tepi atas blok oranye (meniru bentuk penutup Duolingo) ---------- */

// Tepi atas blok oranye BUKAN bukit, melainkan cekungan: rata di kiri-kanan, lalu melengkung turun di tengah seperti
// mangkuk (dua tingkat: landasan lalu dasar). Maskot berdiri di dalam cekungan, benda-benda aplikasi melayang di
// sekitarnya dan sebagian menimpa tepi oranye. Satu adegan berskala tetap (tidak direntangkan): satuan = px pada skala
// 1, tengah x = 0, kanvas 3000 × 420, tepi bawah menyatu dengan blok kaki halaman.
// Riwayat (lima versi BUKIT ditolak sebelum pemilik menemukan sebabnya: "yang kurang adalah bukit, coba lihat Duolingo
// dia bagus"): lengkung polos, bukit tipis, bukit tinggi, bukit datar + benda bertumpuk, bukit + benda berjajar.
// Jangan kembali ke bentuk cembung (bukit/gundukan).
const BASIN =
  "M-1500 110H-470C-410 110-368 126-332 168C-294 212-262 256-200 264C-150 270-120 284-84 312C-54 335-30 346 0 346C30 346 54 335 84 312C120 284 150 270 200 264C262 256 294 212 332 168C368 126 410 110 470 110H1500V420H-1500Z";

/** Benda melayang: (x, y) = titik tengahnya, w × h = kotak gambarnya sebelum diskalakan k, rot = miring (derajat). */
function Float({ x, y, k = 1, w, h, rot = 0, className, children }: { x: number; y: number; k?: number; w: number; h: number; rot?: number; className?: string; children: React.ReactNode }) {
  return (
    <g className={className} transform={`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(${-w / 2} ${-h / 2})`}>
      {children}
    </g>
  );
}

/**
 * Peralihan dari halaman ke blok kaki halaman oranye. Bendanya hal yang dikenali mahasiswa dari aplikasi ini, sama dengan
 * ilustrasi bagian lain: lembar PDF, slide, buku catatan (materi & catatan, kiri) lalu papan mind map, sepasang kartu,
 * lembar nilai A+ bermedali (hasil belajar, kanan). Lencana centang & api streak ditolak pemilik ("gak relevan"); jangan
 * memakai simbol lepas seperti itu. HP hanya menampilkan yang dekat maskot (dua benda terluar disembunyikan).
 */
export function ClosingScene() {
  return (
    // --s = skala seluruh adegan per lebar layar
    <div aria-hidden className="relative select-none [--s:0.6] sm:[--s:0.8] lg:[--s:1]">
      <svg viewBox="-1500 0 3000 420" preserveAspectRatio="xMidYMax slice" fill="none" className="block h-[calc(420px*var(--s))] w-full">
        <path d={BASIN} className="fill-[var(--primary-solid)]" />

        {/* Kiri (materi & catatan): lembar PDF menimpa bahu cekungan, buku catatan di landasan, slide kuning melayang */}
        <Float className="max-sm:hidden" x={-330} y={152} k={1.42} w={84} h={100} rot={-6}>
          <PdfPage small x={10} y={8} rot={-9} />
        </Float>
        <Float x={-206} y={214} k={1.2} w={86} h={102}>
          <g transform="rotate(-6 44 54)">
            <rect x="14" y="20" width="62" height="80" rx="8" fill="#1D4ED8" />
            <path fill="#F97316" d="M56 6h10v30l-5-5.5-5 5.5Z" />
            <rect x="14" y="14" width="62" height="80" rx="8" fill="#3B82F6" />
            <path fill="#2563EB" d="M22 14h5v80h-5a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z" />
            <path fill="#EA580C" d="M56 14h10v14l-5-5.5-5 5.5Z" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x="8" y={25 + i * 17} width="13" height="5.5" rx="2.75" fill="#E2E8F0" />
            ))}
            <rect x="33" y="40" width="35" height="26" rx="6" fill="#fff" />
            <Bar x={38.5} y={46.5} w={24} h={4.5} fill="#FB923C" />
            <Bar x={38.5} y={55} w={16} h={4.5} />
          </g>
        </Float>
        <Float x={-214} y={76} k={1.12} w={108} h={84} rot={-9}>
          <Tile x={6} y={6} w={96} h={68} r={10} fill="#FDE68A" edge="#EAB308" line="none">
            <Bar x={11} y={12} w={44} h={8} fill="#fff" opacity={0.9} />
            <Bar x={11} y={29} w={32} h={5.5} fill="#fff" opacity={0.65} />
            <Bar x={11} y={41} w={26} h={5.5} fill="#fff" opacity={0.65} />
            <circle cx="72" cy="42" r="14" fill="#FB923C" />
            <path fill="#fff" fillOpacity=".85" d="M72 42V28a14 14 0 0 1 13.3 18.3Z" />
          </Tile>
        </Float>

        {/* Kanan (hasil belajar): papan mind map melayang, sepasang kartu di landasan, lembar A+ bermedali menimpa bahu */}
        <Float x={214} y={76} k={1.1} w={112} h={92} rot={8}>
          <Tile x={6} y={6} w={100} h={76} r={10}>
            <path stroke="#3B82F6" strokeWidth="2.6" strokeLinecap="round" d="M40 38C50 38 48 18 58 18" />
            <path stroke="#22C55E" strokeWidth="2.6" strokeLinecap="round" d="M40 38h18" />
            <path stroke="#EAB308" strokeWidth="2.6" strokeLinecap="round" d="M40 38C50 38 48 58 58 58" />
            <MapNode x={58} y={11} w={32} h={14} fill="#60A5FA" edge="#3B82F6" />
            <MapNode x={58} y={31} w={32} h={14} fill="#4ADE80" edge="#22C55E" />
            <MapNode x={58} y={51} w={32} h={14} fill="#FACC15" edge="#EAB308" />
            <MapNode x={9} y={29} w={32} h={18} fill="#F97316" edge="#C2410C" />
          </Tile>
        </Float>
        <Float x={210} y={214} k={1.16} w={100} h={100}>
          <Tile x={8} y={14} w={50} h={66} r={9} rot={-14} fill="#FDE68A" edge="#EAB308" line="none">
            <Bar x={9} y={12} w={32} h={5} fill="#fff" opacity={0.8} />
            <Bar x={9} y={22} w={22} h={5} fill="#fff" opacity={0.8} />
          </Tile>
          <Tile x={40} y={22} w={50} h={66} r={9} rot={7} fill="#BFDBFE" edge="#60A5FA" line="none">
            <text x="25" y="45" textAnchor="middle" fill="#3B82F6" fontSize="30" fontWeight="700" className="font-display">
              ?
            </text>
          </Tile>
        </Float>
        <Float className="max-sm:hidden" x={338} y={150} k={1.3} w={104} h={106} rot={4}>
          <Tile x={14} y={8} w={68} h={84} r={9} rot={8}>
            <Bar x={11} y={12} w={30} h={5} />
            <Bar x={11} y={22} w={46} h={5} />
            <text x="30" y="62" textAnchor="middle" fill="#EA580C" fontSize="30" fontWeight="700" className="font-display">
              A+
            </text>
          </Tile>
          <path fill="#3B82F6" d="M77 80l-6 20 8-5 5 7 5-20Z" />
          <path fill="#60A5FA" d="M90 80l6 20-8-5-5 7-5-20Z" />
          <circle cx="83.5" cy="78" r="14" fill="#EAB308" />
          <circle cx="83.5" cy="75" r="14" fill="#FACC15" />
          <circle cx="83.5" cy="75" r="7.5" fill="#FDE68A" />
        </Float>
      </svg>
      {/* Maskot berdiri di dalam cekungan: kaki (87% tinggi gambarnya) di y = 310 → 420 − 310 − 13% × 230 ≈ 80 */}
      <div className="absolute bottom-[calc(80px*var(--s))] left-1/2 w-[calc(230px*var(--s))] -translate-x-1/2">
        <Mascot pose="greet" size="fill" />
      </div>
    </div>
  );
}
