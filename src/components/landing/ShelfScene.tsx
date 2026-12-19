"use client";

import { useRef } from "react";
import { rigStartPose, type RigSetup } from "@/lib/maha-rig";
import { MahaFigure } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";
import { Card, Line, MindMapCard, PdfSheet } from "./SceneParts";

/**
 * Penutup landing (2026-12-19), pengganti cekungan ala Duolingo (pemilik: "aku suka footernya tapi sama banget sama
 * Duolingo"). Kaki halaman = panel jingga membulat seperti panel poster v9; adegan ini berdiri di TEPI ATAS panel:
 * Maha mengintip dari balik tepi (kepala dipotong di garis tepi, dua tangan bertumpu di tepi, mata mengikuti kursor,
 * naik dengan adegan rig `pop`) dan benda belajar BERDIRI di tepi seperti di rak (tumpukan buku, lembar PDF bersandar,
 * kertas A+ bermedali, flashcard, papan mind map), bukan melayang.
 *
 * Koordinat adegan 960 × 240 (x −480…480), garis tepi panel di y = EDGE; 30 satuan di bawahnya (jari Maha & alas)
 * menimpa panel. Diskalakan `--s` dari pembungkusnya. HP: dua benda terluar disembunyikan.
 */
export const SHELF_EDGE = 210;
const K = 1.3;
// Maha (koordinat 200 × 220): garis tepi jatuh tepat di bawah senyumnya (y 138)
const MAHA_T = `translate(${-102 * K} ${SHELF_EDGE - 138 * K}) scale(${K})`;
const SETUP: RigSetup = { scene: "pop", armPivot: { x: 0, y: 0 }, armFrom: 0 };
const START = rigStartPose(1, SETUP);

/** Tangan Maha yang bertumpu di tepi panel (koordinat Maha), dengan alas warna bayangan supaya terbaca di depan badan. */
function Paw({ x, rot }: { x: number; rot: number }) {
  return (
    <g transform={`rotate(${rot} ${x} 138)`}>
      <ellipse cx={x} cy="141.5" rx="17" ry="11.5" fill="var(--maha-shade)" />
      <ellipse cx={x} cy="138" rx="17" ry="11.5" fill="var(--maha-body)" />
    </g>
  );
}

/** Buku tergeletak (punggung menghadap depan): sampul berwarna, alas gelap, label putih, pita punggung. */
function Book({ x, y, w, fill, deep, rot = 0 }: { x: number; y: number; w: number; fill: string; deep: string; rot?: number }) {
  const h = 28;
  return (
    <g transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y} width={w} height={h} rx="7" fill={deep} />
      <rect x={x} y={y} width={w} height={h - 5} rx="7" fill={fill} />
      <rect x={x + 16} y={y + 7.5} width={Math.min(56, w * 0.4)} height="8" rx="4" fill="#fff" opacity="0.85" />
      <rect x={x + w - 30} y={y} width="8" height={h - 5} fill={deep} opacity="0.5" />
    </g>
  );
}

export function ShelfScene({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  // wajah Maha (102, 105) → (0, ±167) di adegan 960 × 240
  useMahaRig(svgRef, SETUP, { stillOnPhone: true, startScale: 1, follow: { x: 0.5, y: 0.7 } });
  return (
    <svg ref={svgRef} viewBox="-480 0 960 240" fill="none" aria-hidden className={className}>
      <defs>
        <clipPath id="shelf-head">
          <rect x="-480" y="-100" width="960" height={SHELF_EDGE + 100} />
        </clipPath>
        <clipPath id="shelf-paws">
          <rect x="-480" y="-100" width="960" height={SHELF_EDGE + 113} />
        </clipPath>
      </defs>

      {/* kiri: lembar PDF bersandar ke tumpukan buku */}
      <g className="max-sm:hidden">
        <PdfSheet x={-448} y={84} rot={-9} />
      </g>
      <Book x={-322} y={SHELF_EDGE - 28} w={158} fill="var(--flat-blue)" deep="var(--flat-blue-deep)" />
      <Book x={-308} y={SHELF_EDGE - 56} w={136} fill="var(--flat-green)" deep="var(--flat-green-deep)" rot={-1.5} />
      <Book x={-330} y={SHELF_EDGE - 84} w={124} fill="var(--flat-amber)" deep="var(--flat-amber-deep)" rot={2.5} />

      {/* tengah: Maha mengintip dari balik tepi panel */}
      <g clipPath="url(#shelf-head)">
        <g transform={MAHA_T}>
          <MahaFigure pose="wave" headOnly level start={START} />
        </g>
      </g>
      <g clipPath="url(#shelf-paws)">
        <g transform={MAHA_T}>
          <g data-rig="root" transform={START.root || undefined}>
            <Paw x={34} rot={-10} />
            <Paw x={170} rot={10} />
          </g>
        </g>
      </g>

      {/* kanan: kertas A+ bermedali berdiri, flashcard "?" bersandar, papan mind map */}
      <Card x={152} y={SHELF_EDGE - 114} w={88} h={108} r={12} rot={-5}>
        <Line x={13} y={14} w={40} h={6} />
        <Line x={13} y={26} w={58} h={6} />
        <text x="44" y="78" textAnchor="middle" fill="var(--flat-orange-deep)" fontSize="34" fontWeight="800" className="font-landing">
          A+
        </text>
      </Card>
      <g transform={`translate(222 ${SHELF_EDGE - 50})`}>
        <path fill="var(--flat-blue-deep)" d="M-6 6l-7 22 9-5 6 8 5-22Z" />
        <path fill="var(--flat-blue)" d="M8 6l7 22-9-5-6 8-5-22Z" />
        <circle cx="0" cy="4" r="15" fill="var(--flat-amber-deep)" />
        <circle cx="0" cy="0" r="15" fill="var(--flat-amber)" />
        <circle cx="0" cy="0" r="8" fill="#fff" opacity="0.55" />
      </g>
      <Card x={258} y={SHELF_EDGE - 92} w={64} h={86} r={11} rot={10} fill="var(--flat-blue)" lip="var(--flat-blue-deep)" stroke="none">
        <text x="32" y="56" textAnchor="middle" fill="#fff" fontSize="38" fontWeight="800" className="font-landing">
          ?
        </text>
      </Card>
      <g className="max-sm:hidden">
        <MindMapCard x={346} y={SHELF_EDGE - 94} rot={5} />
      </g>
    </svg>
  );
}
