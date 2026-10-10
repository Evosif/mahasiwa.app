"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Maskot mahasiswa.app: si bulat oranye bertopi toga (kepalanya = logo v6).
 *
 * Tiap halaman memakai ADEGAN sendiri (pose tubuh, ekspresi, benda, gerakan) supaya tidak terasa template
 * (pemilik menolak "tangan kiri ke atas semua") dan TANPA partikel/kilau/aura/confetti (ditolak "slop"):
 * - wave: melambai (Chat)
 * - read: membaca buku, mata menyusuri halaman (belum ada materi)
 * - present: memamerkan lembar ujian A+ (Ujian kosong)
 * - raise: angkat tangan seperti mau menjawab di kelas (Kuis kosong)
 * - write: duduk di balik meja, menulis di kertas dengan pensil besar (menyusun prediksi soal; terbaca juga di 48px)
 * - fight: tinju terkepal, alis serius (Soal Ujian materi kosong)
 * - peek: mengintip dari balik map (Mata Kuliah kosong)
 * - cards / cards-cheer: kipas kartu sambil mengedip / melempar kartu (Flashcards)
 * - podium: di podium juara mengangkat piala (Leaderboard kosong)
 * - search: kaca pembesar di depan mata, matanya jadi besar (tidak ditemukan)
 * - laptop: mengetik di laptop (materi diproses AI)
 * - map: bingung membaca peta, keringat menetes (404)
 * - think: tangan di dagu, mata ke atas (tidak ada istilah/bab, pratinjau tidak tersedia)
 * - greet: membuka kedua tangan lebar menyambut sambil melompat kecil (sambutan onboarding)
 * - note: memegang papan klip & pensil kecil, mencatat jawabanmu (pertanyaan onboarding)
 * - deal: mata senang, kedua tangan mengacungkan jempol, simetris (tidak dipakai; digantikan "plan")
 * - plan: memegang lembar rencana ceklis dengan kedua tangan (layar "Ini rencana belajarmu" di onboarding)
 * - sit: duduk di atas buku sambil membaca, telapak kaki menghadap pembaca, mata bergantian ke buku & ke pembaca
 *   (khusus hero landing page)
 *
 * Ukuran lewat `size` (responsif): sm = ikon kecil di baris, md = layar kosong, lg = layar utama (404,
 * materi diproses), fill = selebar pembungkus (ilustrasi landing). Animasi di globals.css (bagian "Maskot"). Pose yang tidak dikenal jatuh ke "wave".
 */
export type MascotPose =
  | "wave"
  | "read"
  | "present"
  | "raise"
  | "write"
  | "fight"
  | "peek"
  | "cards"
  | "cards-cheer"
  | "podium"
  | "search"
  | "laptop"
  | "map"
  | "think"
  | "greet"
  | "note"
  | "deal"
  | "plan"
  | "sit";

export type MascotSize = "sm" | "md" | "lg" | "xl" | "fill";
const SIZES: Record<MascotSize, string> = {
  sm: "size-12",
  md: "size-20 sm:size-[88px]",
  lg: "size-[88px] sm:size-28",
  xl: "size-32 sm:size-40",
  // Mengisi lebar pembungkusnya (adegan ilustrasi landing page, src/components/landing/Art.tsx)
  fill: "aspect-square w-full",
};

type Eyes = "open" | "happy" | "wink";
type Mouth = "open" | "grin" | "smile" | "o" | "tongue" | "flat" | "wobble" | "frown" | "meh";
type Scene = {
  eyes?: Eyes;
  /** Geser arah pandang (mis. menunduk ke buku) */
  look?: string;
  mouth?: Mouth;
  brows?: "serious" | "worried";
  /** Transform topi (bawaan miring sedikit seperti logo; "greet" memindahkannya ke tangan) */
  cap?: string;
  shadow?: boolean;
  /** Di belakang semuanya dan tidak ikut bergerak (podium) */
  under?: React.ReactNode;
  /** Tangan di belakang badan */
  back?: React.ReactNode;
  /** Di depan badan, di bawah topi (tangan di dagu/menyeka mata) */
  mid?: React.ReactNode;
  /** Benda yang dipegang, ikut bergerak bersama badan */
  front?: React.ReactNode;
  /** Di depan semuanya dan tidak ikut bergerak (map tempat mengintip) */
  over?: React.ReactNode;
};

const SKIN = "#F97316";
const INK = "#1C263A";
const BODY = "M24 16c10.8 0 19 7.6 19 17.2V40c0 7.4-6 11.8-13.2 11.8H18.2C11 51.8 5 47.4 5 40v-6.8C5 23.6 13.2 16 24 16Z";

/**
 * Tangan dari bahu (x, y) yang mengarah ke atas lalu diputar `a` derajat searah jarum jam.
 * Sengaja pendek & gemuk tanpa bola di ujung: batang panjang kurus + bola ditolak "kepanjangan dan jelek".
 */
function Arm({ x, y, a, len = 8, className, children }: { x: number; y: number; a: number; len?: number; className?: string; children?: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <g className={className}>
        <rect x="-3.6" y={2 - len} width="7.2" height={len} rx="3.6" fill={SKIN} />
        {children}
      </g>
    </g>
  );
}
function Hand({ x, y, className }: { x: number; y: number; className?: string }) {
  return <circle className={className} cx={x} cy={y} r="2.9" fill={SKIN} />;
}
/** Kartu kecil yang dilempar; animasi di pembungkus supaya rotasi kartunya tidak tertimpa. */
function TossCard({ fill, x, y, r, className }: { fill: string; x: number; y: number; r: number; className: string }) {
  return (
    <g className={className}>
      <rect x={x} y={y} width="7.5" height="10.5" rx="1.2" fill={fill} stroke="#CBD5E1" strokeWidth=".5" transform={`rotate(${r} ${x + 3.75} ${y + 5.25})`} />
    </g>
  );
}

/** Buku terbuka yang dibaca (pose read & sit). */
const openBook = (
  <>
    <path fill="#3B82F6" d="M24 40.2c-3.7-1.9-8.5-2.4-13-1.6v10c4.5-.8 9.3-.3 13 1.6 3.7-1.9 8.5-2.4 13-1.6v-10c-4.5-.8-9.3-.3-13 1.6Z" />
    <path fill="#fff" d="M23.3 39.4c-3.3-1.7-7.4-2.1-11.3-1.5v9.4c3.9-.6 8-.2 11.3 1.5Zm1.4 0c3.3-1.7 7.4-2.1 11.3-1.5v9.4c-3.9-.6-8-.2-11.3 1.5Z" />
    <path stroke="#CBD5E1" strokeWidth=".8" strokeLinecap="round" d="M14.5 41.2c2-.2 4.4 0 6.5.8M14.5 43.8c2-.2 4.4 0 6.5.8M27 42c2.1-.8 4.5-1 6.5-.8M27 44.6c2.1-.8 4.5-1 6.5-.8" />
    <Hand x={11.5} y={44.5} />
    <Hand x={36.5} y={44.5} />
  </>
);
/** Telapak kaki menghadap depan (duduk); menutupi kaki bawaan di belakang badan. */
function Sole({ x, className }: { x: number; className?: string }) {
  return (
    <g className={className}>
      <ellipse cx={x} cy="52.8" rx="5.3" ry="3.7" fill="#EA580C" />
      <ellipse cx={x} cy="53.3" rx="3.1" ry="2" fill="#FB923C" />
    </g>
  );
}
/** Buku tertutup tempat duduk, sisi halamannya menghadap depan (warna sampul = topi). */
const seatBook = (
  <g transform="rotate(1.5 24 54)">
    <rect x="-1.5" y="50.6" width="51" height="7" rx="1.4" fill="#2A3550" stroke="#3A4666" strokeWidth=".6" />
    <path fill="#fff" d="M1.2 51.8h48.3v4.6H1.2Z" />
    <path stroke="#CBD5E1" strokeWidth=".45" d="M1.2 53.3h48.3M1.2 54.9h48.3" />
  </g>
);

const armDownLeft = <Arm x={6.6} y={40} a={214} len={9.5} />;
const armDownRight = <Arm x={41.4} y={40} a={146} len={9.5} />;

/** Piala; titik tengahnya (46.5, 39.2) supaya mudah dipindah & diperbesar. */
const trophy = (
  <>
    <path stroke="#EAB308" strokeWidth="1.2" d="M42.3 34.4h-1.4a1.8 1.8 0 0 0 0 3.6h1.8M50.7 34.4h1.4a1.8 1.8 0 0 1 0 3.6h-1.8" />
    <path fill="#FACC15" d="M42 33h9v3.6a4.5 4.5 0 0 1-9 0Z" />
    <path stroke="#fff" strokeOpacity=".75" strokeLinecap="round" d="M44.1 34.4v2" />
    <rect x="45.7" y="40.9" width="1.6" height="2.5" fill="#EAB308" />
    <rect x="43.3" y="43.2" width="6.4" height="2.3" rx=".8" fill="#CA8A04" />
  </>
);
/** Podium juara 1 di bawah kaki */
const podium = (
  <>
    <rect x="7" y="53" width="34" height="9.5" rx="1.8" fill="#2A3550" stroke="#3A4666" strokeWidth=".8" />
    <rect x="7" y="53" width="34" height="2.2" rx="1.1" fill="#FACC15" />
    <path stroke="#FACC15" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M23.2 57.9l1.4-1.1v4.3" />
  </>
);
/** Kepalan dengan ibu jari tegak (bentuk tangan kanan; tangan kiri memakai versi cermin). */
const thumbFist = (
  <>
    <rect x="-2.9" y="-8.8" width="3.4" height="7.4" rx="1.7" fill={SKIN} />
    <rect x="-4" y="-3.6" width="8" height="7.2" rx="2.8" fill={SKIN} />
    <path stroke="#EA580C" strokeOpacity=".55" strokeWidth=".7" strokeLinecap="round" d="M.4 -1.4h2.6M.4 .6h2.6M.4 2.4h2.2" />
  </>
);
const SCENES: Record<MascotPose, Scene> = {
  wave: {
    back: (
      <>
        <Arm x={6.6} y={36} a={-42} len={11.5} className="mascot-wave-arm" />
        {armDownRight}
      </>
    ),
  },
  read: {
    mouth: "smile",
    front: openBook,
  },
  present: {
    front: (
      <>
        <g transform="rotate(-5 24 46)">
          <rect x="13" y="38.5" width="22" height="15.5" rx="1.6" fill="#fff" stroke="#CBD5E1" strokeWidth=".7" />
          <path stroke="#CBD5E1" strokeWidth="1.1" strokeLinecap="round" d="M16 41.8h9M16 44.2h6" />
          <path stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" d="M22.6 51.6 25.4 44.6 28.2 51.6M23.6 49.2h3.6M30 47.4h3.2M31.6 45.8V49" />
        </g>
        <Hand x={13.4} y={46.8} />
        <Hand x={34.6} y={45} />
      </>
    ),
  },
  raise: {
    mouth: "grin",
    back: (
      <>
        {armDownLeft}
        <Arm x={40.6} y={34} a={20} len={15} className="mascot-eager" />
      </>
    ),
  },
  // Menulis di meja: siluet tegas supaya terbaca juga di ukuran kecil (48px di baris "Menyusun soal…");
  // versi lama (pensil melintang dipeluk dua tangan + lidah) jadi gumpalan di ukuran kecil.
  write: {
    look: "translate(1.3 1.3)",
    mouth: "smile",
    shadow: false,
    over: (
      <>
        <ellipse className="fill-ink/10" cx="24" cy="57.6" rx="25" ry="1.7" />
        {/* Meja (warna topi) */}
        <path fill="#3A4666" d="M0 46.5h48l3 3H-3Z" />
        <path fill="#2A3550" d="M-3 49.5h54v5a1.5 1.5 0 0 1-1.5 1.5h-51A1.5 1.5 0 0 1-3 54.5Z" />
        <path stroke="#52607D" strokeWidth=".8" d="M-3 49.9h54" />
        {/* Kertas: judul oranye, baris abu, baris yang sedang ditulis berakhir di ujung pensil */}
        <g transform="rotate(-4 24 46)">
          <rect x="10" y="41.4" width="28.5" height="9.4" rx="1.2" fill="#fff" stroke="#CBD5E1" strokeWidth=".6" />
          <path stroke="#FB923C" strokeWidth="1.4" strokeLinecap="round" d="M13.2 44h8.4" />
          <path stroke="#CBD5E1" strokeWidth="1" strokeLinecap="round" d="M13.2 46.4h19.5M13.2 48.8h11" />
          <path stroke="#64748B" strokeWidth="1" strokeLinecap="round" d="M26.4 48.8h9.6" />
        </g>
        <Hand x={10.6} y={47.2} />
        {/* Pensil besar di tangan kanan, ujungnya di kertas, menyembul di sisi kanan badan */}
        <g className="mascot-pencil">
          <g transform="translate(37 47.4) rotate(-64)">
            <path fill="#FDE68A" d="M0 0 4.2-2.3v4.6Z" />
            <path fill={INK} d="M0 0 1.5-.82v1.64Z" />
            <rect x="4.2" y="-2.3" width="13" height="4.6" fill="#FACC15" />
            <rect x="4.2" y="-.45" width="13" height=".9" fill="#EAB308" />
            <rect x="17.2" y="-2.3" width="1.9" height="4.6" fill="#94A3B8" />
            <rect x="18.6" y="-2.3" width="3.4" height="4.6" rx="1.3" fill="#FB7185" />
            <circle cx="7.4" cy=".4" r="3.1" fill={SKIN} />
          </g>
        </g>
      </>
    ),
  },
  fight: {
    brows: "serious",
    mouth: "flat",
    back: (
      <>
        {armDownLeft}
        <Arm x={41.2} y={36} a={32} len={12.5} className="mascot-pump">
          <path stroke="#EA580C" strokeOpacity=".55" strokeWidth=".7" strokeLinecap="round" d="M-1.6 -8.6h3.2M-1.6 -6.8h3.2" />
        </Arm>
      </>
    ),
  },
  peek: {
    over: (
      <>
        <path fill="#60A5FA" d="M6 38.6a1.8 1.8 0 0 1 1.8-1.8h7.8l2 2.2h22.6a1.8 1.8 0 0 1 1.8 1.8v12.4a1.8 1.8 0 0 1-1.8 1.8H7.8A1.8 1.8 0 0 1 6 53.2Z" />
        <path fill="#3B82F6" d="M6 42.2a1.8 1.8 0 0 1 1.8-1.8h32.4a1.8 1.8 0 0 1 1.8 1.8v11a1.8 1.8 0 0 1-1.8 1.8H7.8A1.8 1.8 0 0 1 6 53.2Z" />
        <rect x="18" y="45.6" width="12" height="4" rx="1" fill="#fff" fillOpacity=".9" />
        <g className="mascot-peek-hands">
          <Hand x={14} y={40.8} />
          <Hand x={34} y={40.8} />
        </g>
      </>
    ),
  },
  cards: {
    eyes: "wink",
    back: (
      <>
        {armDownLeft}
        <Arm x={41.6} y={38} a={60} len={8.4} />
      </>
    ),
    front: (
      <>
        {/* Kipas kartu berporos di tangan (47, 35) */}
        <g className="mascot-fan">
          <rect x="43.25" y="26" width="7.5" height="10.5" rx="1.2" fill="#FDE68A" stroke="#CBD5E1" strokeWidth=".5" transform="rotate(-24 47 35)" />
          <rect x="43.25" y="26" width="7.5" height="10.5" rx="1.2" fill="#BFDBFE" stroke="#CBD5E1" strokeWidth=".5" />
          <g transform="rotate(24 47 35)">
            <rect x="43.25" y="26" width="7.5" height="10.5" rx="1.2" fill="#fff" stroke="#CBD5E1" strokeWidth=".5" />
            <path stroke="#FB923C" strokeWidth="1.1" strokeLinecap="round" d="M45.2 29.4h3.6M45.2 31.6h2.4" />
          </g>
        </g>
        <Hand x={47} y={35} />
      </>
    ),
  },
  "cards-cheer": {
    eyes: "happy",
    mouth: "grin",
    back: (
      <>
        <Arm x={6.6} y={36} a={-42} len={11.5} className="mascot-cheer-arm" />
        <Arm x={41.4} y={36} a={42} len={11.5} className="mascot-cheer-arm mascot-cheer-arm-2" />
      </>
    ),
    front: (
      <>
        <TossCard className="mascot-toss" fill="#FDE68A" x={-6} y={7} r={-18} />
        <TossCard className="mascot-toss mascot-toss-2" fill="#BFDBFE" x={43} y={-0.5} r={16} />
        <TossCard className="mascot-toss mascot-toss-3" fill="#fff" x={46} y={18} r={-8} />
      </>
    ),
  },
  podium: {
    eyes: "happy",
    mouth: "grin",
    shadow: false,
    under: podium,
    back: (
      <>
        {armDownLeft}
        <Arm x={41.2} y={36} a={34} len={12.5} className="mascot-trophy-arm">
          <g transform="translate(0 -9.4) rotate(-34) translate(-46.5 -43.6)">{trophy}</g>
          <circle cx="0" cy="-9.2" r="3.6" fill={SKIN} />
        </Arm>
      </>
    ),
  },
  search: {
    mouth: "o",
    back: armDownLeft,
    front: (
      <>
        <g className="mascot-lens">
          <path stroke="#64748B" strokeWidth="2.6" strokeLinecap="round" d="M34.6 34.4 40.2 40.6" />
          <circle cx="30" cy="30" r="6.3" fill="#DBEAFE" />
          <ellipse cx="30" cy="30.2" rx="4.2" ry="5.2" fill={INK} />
          <circle cx="30" cy="28.3" r="1.7" fill="#fff" />
          <circle cx="30" cy="30" r="6.3" fill="#BFDBFE" fillOpacity=".25" stroke="#64748B" strokeWidth="1.8" />
          <path stroke="#fff" strokeOpacity=".85" strokeLinecap="round" d="M26 27a4.6 4.6 0 0 1 2.6-2.6" />
        </g>
        <Hand x={40.6} y={41} />
      </>
    ),
  },
  laptop: {
    look: "translate(0 1.2)",
    mouth: "smile",
    front: (
      <>
        <rect x="11" y="37.5" width="26" height="13" rx="2" fill="#CBD5E1" stroke="#94A3B8" strokeWidth=".6" />
        {/* Logo kecil di balik layar laptop */}
        <circle cx="24" cy="44" r="2.3" fill="#FB923C" />
        <circle cx="23.2" cy="43.7" r=".38" fill={INK} />
        <circle cx="24.8" cy="43.7" r=".38" fill={INK} />
        <path fill="#94A3B8" d="M8.5 50.5h31l-1.8 2.8H10.3Z" />
        <Hand className="mascot-type" x={15} y={50.2} />
        <Hand className="mascot-type mascot-type-2" x={33} y={50.2} />
      </>
    ),
  },
  map: {
    brows: "worried",
    mouth: "wobble",
    front: (
      <>
        <path className="mascot-drop" fill="#93C5FD" d="M40.6 21.8c1.3 1.8 2 2.9 2 3.8a2 2 0 0 1-4 0c0-.9.7-2 2-3.8Z" />
        <g stroke="#E2C27A" strokeWidth=".5" strokeLinejoin="round">
          <path fill="#FEF3C7" d="M9 39.5l8.7 1.8v12L9 51.5Z" />
          <path fill="#FDE68A" d="M17.7 41.3l8.7-1.8v12l-8.7 1.8Z" />
          <path fill="#FEF3C7" d="M26.4 39.5l8.7 1.8v12l-8.7-1.8Z" />
        </g>
        <path stroke="#EA580C" strokeLinecap="round" strokeDasharray="1.4 1.4" d="M11 48c3-3 6 1 9-2s5-3 8-1" />
        <path stroke="#DC2626" strokeWidth="1.2" strokeLinecap="round" d="M30.3 43.8l2.4 2.4M32.7 43.8l-2.4 2.4" />
        <Hand x={9.3} y={46} />
        <Hand x={34.8} y={46} />
      </>
    ),
  },
  think: {
    mouth: "o",
    back: armDownLeft,
    mid: <Arm x={39.4} y={45.6} a={-60} len={12.5} />,
  },
  greet: {
    eyes: "happy",
    mouth: "grin",
    back: (
      <>
        <Arm x={6.6} y={37} a={-58} len={11.5} className="mascot-open" />
        <Arm x={41.4} y={37} a={58} len={11.5} className="mascot-open mascot-open-2" />
      </>
    ),
  },
  note: {
    look: "translate(1.2 -.4)",
    mouth: "smile",
    front: (
      <>
        <g transform="rotate(-8 17 45.5)">
          <rect x="8.6" y="37.6" width="16.8" height="15.8" rx="1.8" fill="#334155" />
          <rect x="10.2" y="39.6" width="13.6" height="12.4" rx="1" fill="#fff" />
          <rect x="13.6" y="36.4" width="6.8" height="3.2" rx="1" fill="#94A3B8" />
          <path stroke="#EA580C" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" d="M11.8 43.2l1.1 1.1 2-2.2" />
          <path stroke="#CBD5E1" strokeWidth=".9" strokeLinecap="round" d="M16.4 43.2h5.6M11.8 46.6h10.2M11.8 49.4h7" />
        </g>
        <Hand x={9.4} y={47.4} />
        <g className="mascot-pencil">
          <path stroke="#FACC15" strokeWidth="1.9" strokeLinecap="round" d="M23.4 46.4 30.2 50.6" />
          <path stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" d="M30.2 50.6l1.1.7" />
          <path fill={INK} d="M22.1 45.6l1.9.2-.9 1.5Z" />
          <Hand x={29.4} y={50} />
        </g>
      </>
    ),
  },
  // Simetris (pemilik menolak kalender di kiri + jempol di kanan: "jelek, gak simetris"): kedua tangan mengacungkan jempol
  deal: {
    eyes: "happy",
    mouth: "grin",
    back: (
      <>
        <Arm x={6.6} y={37} a={-40} len={11} className="mascot-thumb mascot-thumb-l">
          <g transform="translate(0 -8.6) rotate(40) scale(-1 1)">{thumbFist}</g>
        </Arm>
        <Arm x={41.4} y={37} a={40} len={11} className="mascot-thumb">
          <g transform="translate(0 -8.6) rotate(-40)">{thumbFist}</g>
        </Arm>
      </>
    ),
  },
  // Lembar rencana ceklis (judul oranye + centang) dipegang kedua tangan, ringkas di depan badan bawah
  plan: {
    eyes: "happy",
    mouth: "grin",
    front: (
      <>
        <g transform="rotate(4 24 46)">
          <rect x="14" y="38.5" width="20" height="15" rx="1.6" fill="#fff" stroke="#CBD5E1" strokeWidth=".7" />
          <path stroke="#FB923C" strokeWidth="1.4" strokeLinecap="round" d="M17 41.2h5.6" />
          <path stroke="#EA580C" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" d="M16.9 44.4l1 1 1.9-2.1M16.9 47.6l1 1 1.9-2.1M16.9 50.8l1 1 1.9-2.1" />
          <path stroke="#CBD5E1" strokeWidth=".9" strokeLinecap="round" d="M22 44.6h8.2M22 47.8h6.4M22 51h7.4" />
        </g>
        <Hand x={14.4} y={46.8} />
        <Hand x={33.6} y={45.6} />
      </>
    ),
  },
  // Hero landing: duduk di atas buku (bukan berdiri), buku di pangkuan, wajah menghadap pembaca. Badan diam supaya
  // tetap menempel di buku; yang bergerak hanya mata (buku ↔ pembaca) dan telapak kaki yang berayun kecil.
  sit: {
    shadow: false,
    under: seatBook,
    front: (
      <>
        <g transform="translate(0 -1.2)">{openBook}</g>
        <Sole x={16.5} className="mascot-sole" />
        <Sole x={31.5} className="mascot-sole mascot-sole-2" />
      </>
    ),
  },
};

const MOUTHS: Record<Mouth, React.ReactNode> = {
  open: (
    <>
      <path fill="#7C2D12" stroke="#7C2D12" strokeWidth=".6" strokeLinejoin="round" d="M21 34h6c0 2.1-1.35 3.5-3 3.5S21 36.1 21 34Z" />
      <path fill="#FB7185" d="M22.4 36.8c1-.75 2.2-.75 3.2 0-.45.45-1 .7-1.6.7s-1.15-.25-1.6-.7Z" />
    </>
  ),
  grin: (
    <>
      <path fill="#7C2D12" stroke="#7C2D12" strokeWidth=".6" strokeLinejoin="round" d="M20.2 33.6h7.6c0 2.9-1.7 4.8-3.8 4.8s-3.8-1.9-3.8-4.8Z" />
      <path fill="#FB7185" d="M22.1 37.3c1.1-.9 2.7-.9 3.8 0-.5.6-1.1.9-1.9.9s-1.4-.3-1.9-.9Z" />
    </>
  ),
  smile: <path stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" d="M21.8 34.4c1.2 1.4 3.2 1.4 4.4 0" />,
  o: <ellipse cx="24.6" cy="35.4" rx="1.3" ry="1.5" fill="#7C2D12" />,
  tongue: (
    <>
      <path stroke="#7C2D12" strokeWidth="1.3" strokeLinecap="round" d="M22 35.2h3.8" />
      <ellipse cx="25.9" cy="36.1" rx="1.3" ry="1.1" fill="#FB7185" />
    </>
  ),
  flat: <path stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" d="M22 35.3c1.3.5 2.7.5 4 0" />,
  wobble: <path stroke="#7C2D12" strokeWidth="1.2" strokeLinecap="round" d="M21.6 35.8c.8-.8 1.6-.8 2.4 0s1.6.8 2.4 0" />,
  frown: <path stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" d="M21.6 36.6c1.3-1.3 3.5-1.3 4.8 0" />,
  meh: <path stroke="#7C2D12" strokeWidth="1.4" strokeLinecap="round" d="M21.6 35.6c1.5.5 3.1.3 4.7-.7" />,
};

const HAPPY_EYE_L = "M15.1 31.2c.8-2.6 5-2.6 5.8 0";
const HAPPY_EYE_R = "M27.1 31.2c.8-2.6 5-2.6 5.8 0";

export function Mascot({ className, pose = "wave", size = "md" }: { className?: string; pose?: MascotPose; size?: MascotSize }) {
  // id clipPath unik per maskot (bisa ada lebih dari satu di halaman)
  const clip = "mascot" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const name: MascotPose = pose in SCENES ? pose : "wave";
  const s = SCENES[name];
  const eyes = s.eyes ?? "open";
  return (
    <svg viewBox="-8 -1 64 64" fill="none" aria-hidden className={cn("mascot shrink-0", `mascot-${name}`, SIZES[size], className)}>
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
      </defs>
      {s.shadow !== false && <ellipse className="mascot-shadow fill-ink/10" cx="24" cy="57" rx="13" ry="2.2" />}
      {s.under}
      <g className="mascot-body">
        {/* Kaki */}
        <ellipse cx="16.5" cy="52" rx="5.2" ry="2.7" fill="#EA580C" />
        <ellipse cx="31.5" cy="52" rx="5.2" ry="2.7" fill="#EA580C" />
        {s.back}
        {/* Badan (kepala = logo) */}
        <path fill="#FB923C" d={BODY} />
        <ellipse clipPath={`url(#${clip})`} cx="24" cy="57" rx="24" ry="9.2" fill={SKIN} />
        <ellipse cx="24" cy="44.5" rx="8.5" ry="4.6" fill="#FDBA74" />
        <ellipse cx="12.5" cy="24.5" rx="3.2" ry="1.7" fill="#fff" fillOpacity=".35" transform="rotate(-35 12.5 24.5)" />
        {/* Wajah */}
        <ellipse cx="11.2" cy="35.2" rx="3.2" ry="1.8" fill="#F43F5E" fillOpacity={eyes === "happy" ? ".5" : ".35"} />
        <ellipse cx="36.8" cy="35.2" rx="3.2" ry="1.8" fill="#F43F5E" fillOpacity={eyes === "happy" ? ".5" : ".35"} />
        {eyes === "happy" ? (
          <path stroke={INK} strokeWidth="2" strokeLinecap="round" d={`${HAPPY_EYE_L}${HAPPY_EYE_R}`} />
        ) : eyes === "wink" ? (
          <>
            <ellipse cx="18" cy="30" rx="2.9" ry="3.6" fill={INK} />
            <circle cx="18" cy="28.9" r="1.15" fill="#fff" />
            <path stroke={INK} strokeWidth="2" strokeLinecap="round" d={HAPPY_EYE_R} />
          </>
        ) : (
          <g transform={s.look}>
            <g className="mascot-look">
              <g className="mascot-eyes">
                <ellipse cx="18" cy="30" rx="2.9" ry="3.6" fill={INK} />
                <ellipse cx="30" cy="30" rx="2.9" ry="3.6" fill={INK} />
                <circle cx="18" cy="28.9" r="1.15" fill="#fff" />
                <circle cx="30" cy="28.9" r="1.15" fill="#fff" />
              </g>
              {/* Kelopak tertutup, hanya tampil sekejap saat berkedip */}
              <path className="mascot-lids" stroke={INK} strokeWidth="2" strokeLinecap="round" d="M15.3 30.4c1.6 1.3 3.8 1.3 5.4 0M27.3 30.4c1.6 1.3 3.8 1.3 5.4 0" />
            </g>
          </g>
        )}
        {s.brows === "serious" && <path stroke={INK} strokeWidth="1.5" strokeLinecap="round" d="M14.6 24.6l5.2 1.4M33.4 24.6l-5.2 1.4" />}
        {s.brows === "worried" && <path stroke={INK} strokeWidth="1.4" strokeLinecap="round" d="M14.8 25.8l4.8-1.3M33.2 25.8l-4.8-1.3" />}
        {MOUTHS[s.mouth ?? "open"]}
        {s.mid}
        {/* Topi toga duduk di kepala (sama dengan logo) */}
        <g transform={s.cap ?? "rotate(-8 24 14)"}>
          <path fill="#2A3550" d="M15 12.5v5c0 2 4 3.5 9 3.5s9-1.5 9-3.5v-5Z" />
          <path fill="#1E2638" stroke="#3A4666" strokeWidth=".9" strokeLinejoin="round" d="M24 6.5 39 11.5 24 16.5 9 11.5Z" />
          <path stroke="#FACC15" strokeWidth="1.3" strokeLinecap="round" d="M24 11.5 36 12.5" />
          <circle cx="24" cy="11.5" r="1.5" fill="#FACC15" />
          <g className="mascot-tassel">
            <path stroke="#FACC15" strokeWidth="1.3" strokeLinecap="round" d="M36 12.5v5.2" />
            <path fill="#FACC15" d="M34.6 17.2h2.8l.8 4.3h-4.4Z" />
          </g>
        </g>
        {s.front}
      </g>
      {s.over}
    </svg>
  );
}

/**
 * Avatar jawaban AI di chat: wajah maskot tanpa topi (bukan logo utuh) supaya terasa santai & ramah.
 * `live` = jawaban terbaru: muncul memantul, berkedip, sesekali memiringkan kepala.
 * `mood`: "thinking" = AI belum menulis (mata melirik ke atas), "talking" = AI sedang menulis (mulut buka-tutup).
 * Kedip & bicara lewat opacity, bukan scale (scale pada bagian kecil SVG melar saat digulir di Chrome).
 */
export function MascotFace({ className, live, mood }: { className?: string; live?: boolean; mood?: "thinking" | "talking" }) {
  return (
    <svg
      viewBox="-1 -1 34 34"
      fill="none"
      aria-hidden
      className={cn("mascot-face overflow-visible", live && "is-live", mood && `is-${mood}`, className)}
    >
      <circle cx="16" cy="16" r="16" fill="#FB923C" />
      <path fill="#F97316" d="M1.2 22A16 16 0 0 0 30.8 22 22 22 0 0 1 1.2 22Z" />
      <ellipse cx="9.5" cy="6.8" rx="2.6" ry="1.4" fill="#fff" fillOpacity=".3" transform="rotate(-30 9.5 6.8)" />
      <ellipse cx="7.3" cy="19" rx="2.5" ry="1.4" fill="#F43F5E" fillOpacity=".35" />
      <ellipse cx="24.7" cy="19" rx="2.5" ry="1.4" fill="#F43F5E" fillOpacity=".35" />
      <g className={live || mood ? "mascot-look" : undefined}>
        <g className={live ? "mascot-eyes" : undefined}>
          <ellipse cx="11.2" cy="14" rx="2.3" ry="2.9" fill={INK} />
          <ellipse cx="20.8" cy="14" rx="2.3" ry="2.9" fill={INK} />
          <circle cx="11.2" cy="13.2" r="1" fill="#fff" />
          <circle cx="20.8" cy="13.2" r="1" fill="#fff" />
        </g>
        {live && <path className="mascot-lids" stroke={INK} strokeWidth="1.6" strokeLinecap="round" d="M9.1 14.4c1.2 1 3 1 4.2 0M18.7 14.4c1.2 1 3 1 4.2 0" />}
      </g>
      <g className="mascot-mouth">
        <path fill="#7C2D12" stroke="#7C2D12" strokeWidth=".5" strokeLinejoin="round" d="M13.4 18.6h5.2c0 1.8-1.15 3-2.6 3s-2.6-1.2-2.6-3Z" />
        <path fill="#FB7185" d="M14.6 21c.8-.6 2-.6 2.8 0-.4.4-.9.6-1.4.6s-1-.2-1.4-.6Z" />
      </g>
      {mood === "talking" && <path className="mascot-mouth-shut" stroke="#7C2D12" strokeWidth="1.3" strokeLinecap="round" d="M14.2 19.2c1.1.8 2.5.8 3.6 0" />}
    </svg>
  );
}
