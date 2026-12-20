"use client";

import { useEffect, useRef } from "react";
import { rigStartPose } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { MahaFigure, VIEW } from "@/components/MahaFlat";
import { rigSetup, useMahaRig } from "@/components/MahaRig";

const SETUP = rigSetup("stand");

/**
 * Maha berdiri di samping gelembung pertanyaan Kenalan, seperti Duo di samping gelembung Duolingo (redesign
 * 2026-12-20; versi kepala di dalam lingkaran dinilai pemilik "agak aneh"). Seluruh badan, lengan santai (pose
 * `stand`), rig adegan `stand`: sudah di tempatnya, angguk kecil + kedip saat muncul, lalu diam-hidup. Komponen ini
 * tidak dipasang ulang antar-pertanyaan; tiap pertanyaan berganti (`cue`) Maha mengangguk (`nod`). Mata mengikuti
 * kursor di desktop.
 */
export function MahaAvatar({ cue, className }: { cue: string; className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104) di viewBox full "8 8 188 202" → (0,5; 0,48)
  const rig = useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.48 } });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    rig.current?.nod();
  }, [cue, rig]);
  return (
    <svg ref={svgRef} viewBox={VIEW.stand.full} overflow="visible" aria-hidden className={cn("block shrink-0", className)}>
      <MahaFigure pose="stand" start={rigStartPose(1, SETUP)} />
    </svg>
  );
}
