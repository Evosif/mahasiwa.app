"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { MahaFigure, VIEW } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Adegan `wake` (src/lib/maha-rig.ts): naik pelan dengan mata terpejam → mata membuka → lirik kiri, kanan → kedip → menatap. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 54, y: 128 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/**
 * Maha berdiri utuh (pose `stand`, kedua lengan santai) di sambutan Kenalan, langsung di halaman: tanpa kartu/latar
 * berwarna (pemilik: "siapa yang suruh harus card berwarna dan ada Maha di dalamnya"). Mata mengikuti kursor di desktop.
 */
export function WelcomeMaha({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104) di viewBox "8 8 188 202" → (0,5; 0,48)
  useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.48 } });
  return (
    <svg ref={svgRef} viewBox={VIEW.stand.full} overflow="visible" aria-hidden className={className}>
      <MahaFigure pose="stand" start={START} />
    </svg>
  );
}
