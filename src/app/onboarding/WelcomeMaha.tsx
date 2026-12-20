"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { cheerArm, MahaFigure, VIEW } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/** Adegan `wake` (src/lib/maha-rig.ts): bangun → melirik → sorak "\ > < /" dengan senyum terbuka → tangan turun → idle. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 0, y: 0 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/**
 * Lengan sorak, satu per sisi (`[data-cheer-arm]`): bentuknya di-morph rig tiap frame lewat `cheerArm(cheer, side)`
 * (santai → "\ /"), ala deformer Live2D. Bentuk awal = santai.
 */
function CheerArm({ side, fill }: { side: "L" | "R"; fill: string }) {
  const s = cheerArm(0, side);
  return (
    <g data-cheer-arm={side}>
      <path d={s.d} fill={fill} />
      <circle {...s.start} fill={fill} />
      <circle {...s.end} fill={fill} />
    </g>
  );
}

/**
 * Maha di sambutan Kenalan, langsung di halaman (tanpa kartu berwarna). Senyum ber-rig (`smile="happy"`): mulai garis,
 * mekar terbuka saat bersorak. Mata mengikuti kursor di desktop. Lengan & badan panjang ada di grup `root` + `body` yang
 * sama dengan gambar Maha, jadi ikut naik, miring, dan squash bersama badan. Lengan kanan (warna bayangan) di belakang
 * badan, lengan kiri di depan.
 * - `long` (HP): kepala tegak tanpa perut, badannya diteruskan lurus ke bawah sampai di balik bilah tombol.
 * - default (desktop): berdiri utuh (pose `stand`, tanpa lengan bawaan).
 */
export function WelcomeMaha({ className, long = false }: { className?: string; long?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // titik tengah wajah (102, 104): viewBox panjang "4 4 196 210" → (0,5; 0,48); berdiri "8 8 188 202" → (0,5; 0,48)
  useMahaRig(svgRef, SETUP, { startScale: 1, follow: { x: 0.5, y: 0.48 } });
  const rigged = (children: React.ReactNode) => (
    <g data-rig="root" transform={START.root || undefined}>
      <g transform={long ? undefined : "rotate(-4 102 200)"}>
        <g data-rig="body">{children}</g>
      </g>
    </g>
  );
  return (
    <svg ref={svgRef} viewBox={long ? "4 4 196 210" : VIEW.stand.full} overflow={long ? "hidden" : "visible"} aria-hidden className={className}>
      {rigged(
        <>
          <CheerArm side="R" fill="var(--maha-shade)" />
          {long && <rect x="38" y="140" width="128" height="300" transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />}
        </>,
      )}
      {long ? (
        <MahaFigure pose="wave" headOnly level start={START} smile="happy" mouthClipId="maha-mouth-welcome-long" />
      ) : (
        <MahaFigure pose="stand" start={START} smile="happy" mouthClipId="maha-mouth-welcome" />
      )}
      {rigged(<CheerArm side="L" fill="var(--maha-body)" />)}
    </svg>
  );
}
