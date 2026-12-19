import { FlatIcon } from "@/components/FlatIcon";
import { cn } from "@/lib/utils";
import { FormatBadge } from "./Art";
import { Card, ChapterCard, FlashPair, Line, MindMapCard, PdfSheet, QuizCard } from "./SceneParts";

/**
 * Ilustrasi langkah "Cara kerjanya" & kartu poster Ujian di landing page v9 (flat, warna token, alas 3D tipis).
 * Tiap ubin satu hal yang memang ada di aplikasi: unggah materi, pahami per bab (catatan + mind map), latihan
 * (flashcard + kuis). Diam; muncul lewat `data-reveal`.
 */

/**
 * Langkah 1: kotak unggah putih bertepi putus-putus (seperti kotak unggah di popup Materi Baru) dan lencana format
 * materi yang meluncur masuk dari atas; satu sudah setengah masuk. Tanpa Maha (versi Maha memeluk map dinilai pemilik
 * "Mahanya terasa aneh": kecil, melayang, badan tertutup map).
 */
export function UploadArt({ className }: { className?: string }) {
  // lencana selebar 15% gambar (bukan px tetap) supaya tetap seimbang saat gambar mengecil di HP
  const badge = "absolute h-auto w-[15%]";
  return (
    <div aria-hidden className={cn("relative mx-auto aspect-[4/3] w-full max-w-[250px] sm:max-w-[300px]", className)}>
      <div className="absolute inset-x-[17%] bottom-[7%] top-[40%] rounded-2xl border-2 border-[var(--maha-paper-line)] bg-white shadow-[0_5px_0_var(--maha-paper-line)]">
        <div className="absolute inset-[8%] flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--maha-paper-line)]">
          <FlatIcon name="upload" className="h-auto w-[26%]" />
          <span className="mt-[7%] block h-[7%] w-[44%] rounded-full bg-[var(--maha-paper-line)]" />
        </div>
      </div>
      <FormatBadge kind="pdf" className={cn(badge, "left-[7%] top-[17%] -rotate-[14deg]")} />
      <FormatBadge kind="word" className={cn(badge, "left-[27%] top-[2%] rotate-[8deg]")} />
      <FormatBadge kind="ppt" className={cn(badge, "right-[27%] top-[4%] -rotate-[6deg]")} />
      <FormatBadge kind="youtube" className={cn(badge, "right-[7%] top-[19%] rotate-[12deg]")} />
      <FormatBadge kind="foto" className={cn(badge, "left-[42.5%] top-[27%] -rotate-[4deg]")} />
    </div>
  );
}

/** Ubin 02: kartu bab bertumpuk + papan mind map. */
export function UnderstandArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 240" fill="none" aria-hidden className={cn("mx-auto block h-auto w-full max-w-[250px] sm:max-w-[300px]", className)}>
      <ChapterCard x={26} y={108} rot={-8} n={3} color="var(--flat-green)" deep="var(--flat-green-deep)" />
      <ChapterCard x={40} y={64} rot={-3} n={2} color="var(--flat-blue)" deep="var(--flat-blue-deep)" />
      <ChapterCard x={54} y={20} rot={4} n={1} color="var(--flat-orange)" deep="var(--flat-orange-deep)" />
      <MindMapCard x={186} y={116} rot={9} />
    </svg>
  );
}

/** Ubin 03: sepasang flashcard + kartu soal pilihan ganda. */
export function PracticeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 240" fill="none" aria-hidden className={cn("mx-auto block h-auto w-full max-w-[250px] sm:max-w-[300px]", className)}>
      <g transform="translate(28 36) scale(1.25)">
        <FlashPair x={0} y={0} />
      </g>
      <g transform="translate(168 96) scale(1.18)">
        <QuizCard x={0} y={0} rot={6} />
      </g>
    </svg>
  );
}

/** Poster Ujian: lembar soal tahun lalu & kartu prediksi soal melayang di samping Maha. */
export function ExamCards({ className }: { className?: string }) {
  // `className` untuk pembungkus (posisi & lebar); SVG selalu selebar pembungkusnya (cn tanpa tailwind-merge, jadi
  // lebar jangan ditumpuk di elemen yang sama)
  return (
    <div aria-hidden className={className}>
    <svg viewBox="0 0 300 300" fill="none" className="block h-auto w-full">
      <PdfSheet x={20} y={24} rot={-10} />
      <g transform="translate(130 150) scale(1.15)">
        <QuizCard x={0} y={0} rot={7} />
      </g>
      <Card x={150} y={30} w={90} h={96} r={14} rot={9} fill="var(--flat-amber)" lip="var(--flat-amber-deep)" stroke="none">
        <text x="45" y="64" textAnchor="middle" fill="#fff" fontSize="46" fontWeight="800" className="font-landing">
          ?
        </text>
        <Line x={16} y={78} w={58} h={6} fill="#fff" opacity={0.85} />
      </Card>
    </svg>
    </div>
  );
}
