"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { Limb, limb, MahaFigure, VIEW } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/**
 * Lengan "yahuuu": digambar dalam posisi terangkat ke atas-luar dari bahu kiri. Saat santai diputar −145° di bahu
 * sehingga lurus ke bawah DI BALIK badan (tidak terlihat sama sekali, Maha tampak seperti versi panjang tanpa tangan);
 * saat bersorak keduanya muncul dari sisi badan membentuk "\ /". Lengan kanan = cerminan lengan kiri (grup di-flip di
 * x 102), jadi satu rotasi rig (`arm`) menggerakkan keduanya simetris. Versi lengan pendek yang terlihat saat santai
 * ditolak pemilik ("tangan biasanya aneh, style manusia").
 */
const ARM_UP = limb([62, 136], [30, 112], [18, 74], 25, 21);
/** Adegan `wake` (src/lib/maha-rig.ts): bangun → melirik → sorak "\ > < /" dengan senyum terbuka → tangan turun → idle. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 62, y: 136 }, armFrom: -145 };
const START = rigStartPose(1, SETUP);

/**
 * Maha di sambutan Kenalan, langsung di halaman (tanpa kartu berwarna). Senyum ber-rig (`smile="happy"`): mulai garis,
 * mekar terbuka saat bersorak. Mata mengikuti kursor di desktop.
 * - `long` (HP): kepala tegak dengan dua lengan di belakang badan, badannya diteruskan lurus ke bawah (persegi dengan
 *   kemiringan yang sama, ikut naik bersama rig) sampai di balik bilah tombol bawah ("yang panjang").
 * - default (desktop): berdiri utuh (pose `stand`, kedua lengan santai).
 */
export function WelcomeMaha({ className, long = false }: { className?: string; long?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104): viewBox panjang "4 4 196 210" → (0,5; 0,48); berdiri "8 8 188 202" → (0,5; 0,48)
  useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.48 } });
  const arm = (fill: string) => (
    <g data-rig="arm" transform={START.arm}>
      <Limb shape={ARM_UP} fill={fill} />
    </g>
  );
  return (
    <svg ref={svgRef} viewBox={long ? "4 4 196 210" : VIEW.stand.full} overflow={long ? "hidden" : "visible"} aria-hidden className={className}>
      {long ? (
        <>
          <g data-rig="root" transform={START.root || undefined}>
            {arm("var(--maha-body)")}
            <g transform="translate(204 0) scale(-1 1)">{arm("var(--maha-shade)")}</g>
            <rect x="38" y="140" width="128" height="300" transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
          </g>
          <MahaFigure pose="wave" headOnly level start={START} smile="happy" mouthClipId="maha-mouth-welcome-long" />
        </>
      ) : (
        <MahaFigure pose="stand" start={START} smile="happy" mouthClipId="maha-mouth-welcome" />
      )}
    </svg>
  );
}
