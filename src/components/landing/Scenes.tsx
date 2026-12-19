import { MahaFigure } from "@/components/MahaFlat";
import { FlatGlyph, type FlatIconName } from "@/components/FlatIcon";
import { cn } from "@/lib/utils";
import { Card, ChapterCard, Check, Line, PdfSheet, QuizCard } from "./SceneParts";

/**
 * Ilustrasi bagian fitur landing page (Maha v7 + benda belajar flat, warna token). Satu adegan per bagian, isinya
 * hal yang memang ada di aplikasi (bukan janji): materi → catatan per bab, latihan (flashcard & kuis), dan profil
 * belajar (kartu preferensi seperti di halaman Profil). Diam (tanpa animasi terus-menerus); muncul lewat `data-reveal`.
 */
function SceneSvg({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 460 380" fill="none" aria-hidden className={cn("block h-auto w-full", className)}>
      {children}
    </svg>
  );
}

/** Fitur 1: lembar PDF di kiri, Maha memeluk map, tiga kartu bab bernomor berserakan di kanan. */
export function NotesScene({ className }: { className?: string }) {
  return (
    <SceneSvg className={className}>
      <PdfSheet x={14} y={58} rot={-9} />
      <ChapterCard x={306} y={34} rot={7} n={1} color="var(--flat-orange)" deep="var(--flat-orange-deep)" />
      <ChapterCard x={318} y={140} rot={-4} n={2} color="var(--flat-blue)" deep="var(--flat-blue-deep)" />
      <ChapterCard x={300} y={246} rot={6} n={3} color="var(--flat-green)" deep="var(--flat-green-deep)" />
      <g transform="translate(96 152) scale(1.04)">
        <MahaFigure pose="folder" />
      </g>
    </SceneSvg>
  );
}

/** Flashcard besar untuk adegan latihan. */
function BigCard({ x, y, rot, fill, deep, children }: { x: number; y: number; rot: number; fill: string; deep: string; children: React.ReactNode }) {
  return (
    <Card x={x} y={y} w={124} h={160} r={16} rot={rot} fill={fill} lip={deep} stroke="none">
      {children}
    </Card>
  );
}

/** Fitur 2: tiga flashcard berwarna bertumpuk miring (ala kartu berserakan di referensi recap) + kartu soal. */
export function PracticeScene({ className }: { className?: string }) {
  return (
    <SceneSvg className={className}>
      <BigCard x={44} y={74} rot={-15} fill="var(--flat-green)" deep="var(--flat-green-deep)">
        <circle cx="62" cy="62" r="26" fill="#fff" fillOpacity=".25" />
        <Check x={62} y={62} s={2.4} />
        <Line x={24} y={112} w={76} h={8} fill="#fff" opacity={0.85} />
        <Line x={24} y={128} w={52} h={8} fill="#fff" opacity={0.85} />
      </BigCard>
      <BigCard x={142} y={48} rot={-2} fill="var(--flat-blue)" deep="var(--flat-blue-deep)">
        <Line x={20} y={26} w={84} h={9} fill="#fff" opacity={0.9} />
        <Line x={20} y={46} w={64} h={9} fill="#fff" opacity={0.9} />
        <Line x={20} y={86} w={84} h={7} fill="#fff" opacity={0.6} />
        <Line x={20} y={101} w={74} h={7} fill="#fff" opacity={0.6} />
        <Line x={20} y={116} w={50} h={7} fill="#fff" opacity={0.6} />
      </BigCard>
      <BigCard x={232} y={82} rot={13} fill="var(--flat-amber)" deep="var(--flat-amber-deep)">
        <text x="62" y="102" textAnchor="middle" fill="#fff" fontSize="72" fontWeight="800" className="font-landing">
          ?
        </text>
      </BigCard>
      <g transform="translate(262 236) scale(1.3)">
        <QuizCard x={0} y={0} rot={-4} />
      </g>
    </SceneSvg>
  );
}

/** Kartu preferensi (seperti kartu Preferensi Belajar di Profil): ikon flat + judul + dua "jawaban" berupa pil
 *  berwarna (seperti pilihan saat Kenalan), jadi kartunya tidak abu-abu polos. */
function PrefCard({ x, y, rot, icon, pills }: { x: number; y: number; rot: number; icon: FlatIconName; pills: [string, string, number][] }) {
  return (
    <Card x={x} y={y} w={148} h={132} r={16} rot={rot}>
      <g transform="translate(14 14) scale(1.25)">
        <FlatGlyph name={icon} />
      </g>
      <Line x={60} y={24} w={70} h={9} fill="var(--maha-ink)" opacity={0.75} />
      {pills.map(([fill, deep, w], i) => (
        <g key={i}>
          <rect x="16" y={70 + i * 28 + 3} width={w} height="18" rx="9" fill={deep} />
          <rect x="16" y={70 + i * 28} width={w} height="18" rx="9" fill={fill} />
          <Line x={26} y={76.5 + i * 28} w={w - 22} h={5} fill="#fff" opacity={0.9} />
        </g>
      ))}
    </Card>
  );
}

/** Fitur 4: tiga kartu profil belajar (Tentang kamu, Targetmu, Cara AI menjelaskan) berserakan. */
export function PersonalScene({ className }: { className?: string }) {
  return (
    <SceneSvg className={className}>
      <PrefCard x={16} y={128} rot={-10} icon="cap" pills={[["var(--flat-blue)", "var(--flat-blue-deep)", 96], ["var(--flat-blue)", "var(--flat-blue-deep)", 70]]} />
      <PrefCard x={296} y={128} rot={10} icon="chat" pills={[["var(--flat-green)", "var(--flat-green-deep)", 104], ["var(--flat-green)", "var(--flat-green-deep)", 78]]} />
      <PrefCard x={156} y={70} rot={1} icon="target" pills={[["var(--flat-orange)", "var(--flat-orange-deep)", 110], ["var(--flat-amber)", "var(--flat-amber-deep)", 84]]} />
    </SceneSvg>
  );
}
