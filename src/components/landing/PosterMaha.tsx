"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { MahaFigure } from "@/components/MahaFlat";
import { MahaRig, useMahaRig } from "@/components/MahaRig";

/**
 * Maha raksasa untuk panel poster landing page (redesign v9, referensi pemilik: kepala karakter raksasa di layar warna
 * solid ala aplikasi mood, kucing hitam yang memenuhi bingkai). Semua mata mengikuti kursor setelah adegan masuk
 * (`follow`, ala VTuber); di HP diam di pose akhir (`stillOnPhone`). Panel induknya `relative overflow-hidden`.
 */

/** Hero: Maha close-up menyapa dari pojok kanan bawah (adegan `hello` seperti Dashboard, tapi jauh lebih besar). */
export function HeroMaha({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      <div className="origin-bottom-right -rotate-6">
        {/* titik tengah wajah di viewBox closeup "0 12 196 158": (102, 105) → (0,52; 0,59) */}
        {/* Animasi masuk juga di HP (pemilik 2026-12-19: "di mobile gak ada transisi masuk Maha nya?") */}
        <MahaRig pose="wave" className="w-full" follow={{ x: 0.52, y: 0.59 }} smile="happy" />
      </div>
    </div>
  );
}

/** Poster Ujian: Maha mengangkat lembar ujian, naik dari tepi bawah panel. */
export function ExamMaha({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      {/* viewBox band pose exam "-28 2 220 188": wajah (102, 105) → (0,59; 0,55) */}
      <MahaRig pose="exam" className="w-full" follow={{ x: 0.59, y: 0.55 }} stillOnPhone />
    </div>
  );
}

/** Kepala Maha saja (seperti avatar), untuk poster hijau: naik dari tepi bawah panel. */
const HEAD_SETUP: RigSetup = { scene: "pop", armPivot: { x: 0, y: 0 }, armFrom: 0 };
/**
 * Tangan "keluar dari dimensi hijau" (pemilik 2026-12-19: "kasih tangan, kaya megang bar-nya, kaya keluar dimensi
 * hijaunya, kaya di footer tapi jangan sama persis"): dua tapak besar bertumpu di tepi bawah panel sambil memeluk sudut
 * bawah pipi, miring tidak sama (kiri lebih besar & miring), dengan alas bayangan supaya terbaca di depan badan. Beda dari
 * footer (tapak kecil sejajar di samping kepala). Ikut naik bersama kepala (data-rig="root"). Tepi panel di y ±138.
 */
function GripPaw({ x, y, rot, rx, ry }: { x: number; y: number; rot: number; rx: number; ry: number }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <ellipse cx={x} cy={y + 3.5} rx={rx} ry={ry} fill="var(--maha-shade)" />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="var(--maha-body)" />
    </g>
  );
}
export function HeadMaha({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104) di viewBox "28 8 150 170" → (0,49; 0,56)
  useMahaRig(svgRef, HEAD_SETUP, { stillOnPhone: true, startScale: 1, follow: { x: 0.49, y: 0.56 } });
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      <svg ref={svgRef} viewBox="28 8 150 170" overflow="visible" className="block w-full">
        <MahaFigure pose="wave" headOnly level start={rigStartPose(1, HEAD_SETUP)} />
        <g data-rig="root" transform={rigStartPose(1, HEAD_SETUP).root || undefined}>
          <GripPaw x={175} y={131} rot={16} rx={17} ry={11.5} />
          <GripPaw x={30} y={128} rot={-22} rx={19} ry={12.5} />
        </g>
      </svg>
    </div>
  );
}
