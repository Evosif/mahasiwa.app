"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { MahaFigure } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Adegan `wake` (src/lib/maha-rig.ts): naik pelan dengan mata terpejam → mata membuka → lirik kiri, kanan → kedip → menatap. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 0, y: 0 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/**
 * Maha raksasa di sambutan Kenalan (moodboard aplikasi mood: karakter memenuhi layar, judul di atas badannya). Kepala
 * tegak tanpa lengan; badannya diteruskan lurus ke bawah (persegi dengan kemiringan yang sama, ikut naik bersama rig)
 * sampai keluar tepi poster, jadi teks sambutan bisa diletakkan di atas badan Maha. Mata mengikuti kursor di desktop.
 */
export function WelcomeMaha({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104) di viewBox "28 14 148 330" → (0,5; 0,27)
  useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.27 } });
  return (
    <svg ref={svgRef} viewBox="28 14 148 330" overflow="visible" aria-hidden className={className}>
      <g data-rig="root" transform={START.root || undefined}>
        <rect x="38" y="140" width="128" height="600" transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
      </g>
      <MahaFigure pose="wave" headOnly level start={START} />
    </svg>
  );
}
