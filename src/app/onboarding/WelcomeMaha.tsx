"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { MahaFigure, VIEW } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Adegan `wake` (src/lib/maha-rig.ts): naik pelan dengan mata terpejam → mata membuka → lirik kiri, kanan → kedip → menatap. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 54, y: 128 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/**
 * Maha di sambutan Kenalan, langsung di halaman (tanpa kartu berwarna). Mata mengikuti kursor di desktop.
 * - `long` (HP): kepala tegak tanpa lengan, badannya diteruskan lurus ke bawah (persegi dengan kemiringan yang sama,
 *   ikut naik bersama rig) sampai di balik bilah tombol bawah. Pemilik lebih suka versi "yang panjang" ini di HP.
 * - default (desktop): berdiri utuh (pose `stand`, kedua lengan santai).
 */
export function WelcomeMaha({ className, long = false }: { className?: string; long?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104): viewBox panjang "28 14 148 200" → (0,5; 0,45); berdiri "8 8 188 202" → (0,5; 0,48)
  useMahaRig(svgRef, SETUP, { startScale: 1, follow: long ? { x: 0.5, y: 0.45 } : { x: 0.5, y: 0.48 } });
  return (
    <svg ref={svgRef} viewBox={long ? "28 14 148 200" : VIEW.stand.full} overflow={long ? "hidden" : "visible"} aria-hidden className={className}>
      {long ? (
        <>
          <g data-rig="root" transform={START.root || undefined}>
            <rect x="38" y="140" width="128" height="300" transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
          </g>
          <MahaFigure pose="wave" headOnly level start={START} />
        </>
      ) : (
        <MahaFigure pose="stand" start={START} />
      )}
    </svg>
  );
}
