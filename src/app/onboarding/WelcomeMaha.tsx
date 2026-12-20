"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { ARM_STAND_L, ARM_STAND_R, Limb, limb, MahaFigure, VIEW } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";

/**
 * Lengan sorak "yahuuu": digambar terangkat ke atas-luar dari bahu kiri; lengan kanan = cerminannya (grup di-flip di
 * x 102), jadi satu rotasi rig (`arm`) menggerakkan keduanya simetris "\ /". Saat tidak bersorak diputar −145° lurus ke
 * bawah DI BALIK badan (tak terlihat) dan yang tampak adalah lengan santai biasa (`ARM_STAND_*`, `[data-rest-arm]`,
 * disembunyikan rig selama lengan sorak terangkat), supaya Maha tidak terlihat buntung.
 */
const ARM_UP = limb([62, 136], [30, 112], [18, 74], 25, 21);
/** Adegan `wake` (src/lib/maha-rig.ts): bangun → melirik → sorak "\ > < /" dengan senyum terbuka → tangan turun → idle. */
const SETUP: RigSetup = { scene: "wake", armPivot: { x: 62, y: 136 }, armFrom: -145 };
const START = rigStartPose(1, SETUP);

/**
 * Maha di sambutan Kenalan, langsung di halaman (tanpa kartu berwarna). Senyum ber-rig (`smile="happy"`): mulai garis,
 * mekar terbuka saat bersorak. Mata mengikuti kursor di desktop. Semua tambahan (lengan, badan panjang) ada di grup
 * `root` + `body` yang sama dengan gambar Maha, jadi ikut naik, miring, dan squash bersama badan (tidak ada sudut yang
 * mencuat saat badan bergoyang).
 * - `long` (HP): kepala tegak tanpa perut, badannya diteruskan lurus ke bawah sampai di balik bilah tombol.
 * - default (desktop): berdiri utuh (pose `stand`).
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
  const cheerArms = (
    <>
      {arm("var(--maha-body)")}
      <g transform="translate(204 0) scale(-1 1)">{arm("var(--maha-shade)")}</g>
    </>
  );
  return (
    <svg ref={svgRef} viewBox={long ? "4 4 196 210" : VIEW.stand.full} overflow={long ? "hidden" : "visible"} aria-hidden className={className}>
      {long ? (
        <>
          <g data-rig="root" transform={START.root || undefined}>
            <g data-rig="body">
              {cheerArms}
              <g data-rest-arm>
                <Limb shape={ARM_STAND_R} fill="var(--maha-shade)" />
              </g>
              <rect x="38" y="140" width="128" height="300" transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
            </g>
          </g>
          <MahaFigure pose="wave" headOnly level start={START} smile="happy" mouthClipId="maha-mouth-welcome-long" />
          <g data-rig="root" transform={START.root || undefined}>
            <g data-rig="body">
              <g data-rest-arm>
                <Limb shape={ARM_STAND_L} fill="var(--maha-body)" />
              </g>
            </g>
          </g>
        </>
      ) : (
        <>
          <g data-rig="root" transform={START.root || undefined}>
            <g transform="rotate(-4 102 200)">
              <g data-rig="body">{cheerArms}</g>
            </g>
          </g>
          <MahaFigure pose="stand" start={START} smile="happy" mouthClipId="maha-mouth-welcome" />
        </>
      )}
    </svg>
  );
}
