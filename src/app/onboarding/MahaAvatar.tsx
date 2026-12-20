"use client";

import { useEffect, useId, useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { MahaFigure } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Kepala Maha naik dari bawah lingkarannya (adegan `pop` tanpa lengan), lalu diam-hidup. */
const SETUP: RigSetup = { scene: "pop", armPivot: { x: 0, y: 0 }, armFrom: 0 };
// Lingkaran latar (koordinat gambar Maha 200×220): pusat sedikit di bawah mata, cukup besar untuk badan-kepala
const CX = 102;
const CY = 118;
const R = 74;

/**
 * "Foto profil" Maha di sebelah gelembung pertanyaan Kenalan (redesign 2026-12-20): kepala Maha v7 tegak di dalam
 * lingkaran jingga lembut. Bagian bawah dipotong lingkaran, bagian atas (telinga & topi) boleh keluar dari lingkaran,
 * jadi saat masuk Maha naik dari dalam lingkaran. Satu komponen dipakai di semua pertanyaan (tidak dipasang ulang),
 * dan tiap pertanyaan berganti (`cue`) Maha mengangguk kecil + kedip (`nod`). Mata mengikuti kursor di desktop.
 * Versi Maha berdiri seluruh badan (pose `stand`) dicoba lalu dikembalikan ke versi ini atas permintaan pemilik.
 */
export function MahaAvatar({ cue, className }: { cue: string; className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const clip = `maha-av-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  // titik tengah wajah (102, 104) di viewBox "20 4 164 192" → (0,5; 0,52)
  const rig = useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.52 } });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    rig.current?.nod();
  }, [cue, rig]);
  return (
    <svg ref={svgRef} viewBox="20 4 164 192" overflow="visible" aria-hidden className={cn("block shrink-0", className)}>
      <defs>
        <clipPath id={clip}>
          <circle cx={CX} cy={CY} r={R} />
          <rect x="-60" y="-80" width="320" height={CY + 80} />
        </clipPath>
      </defs>
      <circle cx={CX} cy={CY} r={R} fill="var(--primary-soft)" />
      <g clipPath={`url(#${clip})`}>
        <MahaFigure pose="wave" headOnly level start={rigStartPose(1, SETUP)} />
      </g>
    </svg>
  );
}
