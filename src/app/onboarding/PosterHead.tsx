"use client";

import { useEffect, useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { MahaFigure } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Adegan `peek` (src/lib/maha-rig.ts): topi & telinga mengintip, naik, melirik judul, kedip "ha? hm?", menunduk ke jawaban. */
const SETUP: RigSetup = { scene: "peek", armPivot: { x: 0, y: 0 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/** Tapak Maha yang bertumpu di tepi bawah poster, alas warna bayangan supaya terbaca di depan badan. */
function Paw({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <ellipse cx={x} cy={y + 3.5} rx="16" ry="11" fill="var(--maha-shade)" />
      <ellipse cx={x} cy={y} rx="16" ry="11" fill="var(--maha-body)" />
    </g>
  );
}

/**
 * Maha di poster pertanyaan Kenalan: kepala tegak mengintip dari tepi bawah poster, dua tapak bertumpu di tepi. Poster
 * induknya `relative overflow-hidden`; tepi bawahnya jatuh tepat di bawah mulut (y 138): `bottom = −40 × lebar / 150`.
 * Tetap terpasang antar-pertanyaan dan bereaksi:
 * - `cue` berganti (pertanyaan lain) → menunduk ke balik tepi lalu muncul lagi (`react("next" | "back")`, arah = `dir`);
 * - `pick` berganti (jawaban dipilih) → melirik ke pilihan, mengangguk, kedip (`react("pick")`).
 * Mata mengikuti kursor di desktop.
 */
export function PosterHead({ cue, dir, pick, className }: { cue: string; dir: "next" | "back"; pick: string; className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104) di viewBox "28 8 150 170" → (0,49; 0,56)
  const rig = useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.49, y: 0.56 } });
  const last = useRef({ cue, pick });
  useEffect(() => {
    const prev = last.current;
    last.current = { cue, pick };
    if (cue !== prev.cue) rig.current?.react(dir);
    else if (pick !== prev.pick && pick) rig.current?.react("pick");
  }, [cue, pick, dir, rig]);
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      <svg ref={svgRef} viewBox="28 8 150 170" overflow="visible" className="block w-full">
        <MahaFigure pose="wave" headOnly level start={START} />
        <g data-rig="root" transform={START.root || undefined}>
          <Paw x={44} y={122} rot={-14} />
          <Paw x={161} y={122} rot={14} />
        </g>
      </svg>
    </div>
  );
}
