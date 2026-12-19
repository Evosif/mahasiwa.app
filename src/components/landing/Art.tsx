import { MahaFlat } from "@/components/MahaFlat";
import { cn } from "@/lib/utils";

/* Gambar landing page yang tersisa dari versi v7 (adegan bagian fitur dengan maskot lama sudah dicadangkan di
   backup/landing-v7/ dan diganti HeroScene/Scenes): lencana format materi `FormatBadge` (dipakai juga kartu materi di
   Dashboard) dan adegan penutup `ClosingScene` (cekungan jingga + benda belajar + Maha v7). Warna palet lama (hex),
   sama di kedua tema. */

const LINE = "#CBD5E1";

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
      {/* Maha v7 (redesign landing 2026-12-19, menggantikan maskot lama `greet`) berdiri di dalam cekungan & melambai
          sekali (MahaFlat pose wave). Telapak kaki di y ≈ 93% tinggi gambar (220 → ±205): bawah gambar 64·s dari tepi
          bawah adegan, jadi telapak ada di dasar cekungan. */}
      <div className="absolute bottom-[calc(58px*var(--s))] left-1/2 w-[calc(220px*var(--s))] -translate-x-1/2">
        <MahaFlat pose="wave" className="block w-full" />
      </div>
    </div>
  );
}
