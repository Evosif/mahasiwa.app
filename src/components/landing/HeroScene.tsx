"use client";

import { useRef } from "react";
import { BOOK_SETUP, rigStartPose } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { MahaFigure } from "@/components/MahaFlat";
import { useMahaRig } from "@/components/MahaRig";
import { Line, PdfSheet, MindMapCard, FlashPair, QuizCard } from "./SceneParts";

/**
 * Hero landing page: "buku pop-up". Maha v7 muncul dari dalam buku yang terbuka (materi → paham), lalu melambai
 * (rig adegan `book`, src/lib/maha-rig.ts), sementara empat benda belajar melayang keluar dari buku: lembar PDF & kartu
 * soal di kiri, papan mind map & sepasang flashcard di kanan (`.hero-fly`, mulai bersamaan dengan rig lewat
 * `data-play`). Benda-benda lalu diam; yang bergerak hanya Maha (diam-hidup halus). HP (< 640px): pose akhir, diam.
 *
 * Koordinat adegan 520 × 470. Maha (koordinat 200 × 220) diskalakan 1,28 dan dipotong tepi halaman buku (`clipPath`):
 * bagian bawah badannya tertutup halaman yang digambar SESUDAH Maha, jadi ia tampak berdiri di lipatan buku.
 */
const K = 1.28;
/** Titik lipatan buku (tengah atas halaman) dalam koordinat adegan; Maha y = 168 (perut bawah) jatuh di sini. */
const SPINE = { x: 260, y: 352 };
const MAHA_T = `translate(${SPINE.x - 102 * K} ${SPINE.y - 168 * K}) scale(${K})`;

/** Benda yang melayang keluar dari buku: offset (fx, fy) = dari posisi akhir ke tengah buku, `delay` dalam detik. */
function Fly({ fx, fy, delay, children }: { fx: number; fy: number; delay: number; children: React.ReactNode }) {
  return (
    <g className="hero-fly" style={{ "--fx": `${fx}px`, "--fy": `${fy}px`, animationDelay: `${delay}s` } as React.CSSProperties}>
      {children}
    </g>
  );
}

export function HeroScene({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  useMahaRig(svgRef, BOOK_SETUP, { stillOnPhone: true, startScale: 1 });
  return (
    <svg ref={svgRef} viewBox="0 0 520 470" fill="none" aria-hidden className={cn("hero-scene block h-auto w-full", className)}>
      <defs>
        {/* Maha hanya terlihat di atas lipatan buku (sedikit di bawahnya tertutup halaman) */}
        <clipPath id="hero-book-clip">
          <rect x="-200" y="-200" width="920" height={SPINE.y + 200} />
        </clipPath>
      </defs>

      {/* Kiri: lembar PDF (materi) & kartu soal pilihan ganda (latihan) */}
      <Fly fx={170} fy={250} delay={0.3}>
        <PdfSheet x={34} y={40} rot={-10} />
      </Fly>
      <Fly fx={190} fy={70} delay={0.55}>
        <QuizCard x={14} y={252} rot={-5} />
      </Fly>
      {/* Kanan: papan mind map (gambaran besar) & sepasang flashcard (mengulang) */}
      <Fly fx={-170} fy={260} delay={0.42}>
        <MindMapCard x={370} y={50} rot={8} />
      </Fly>
      <Fly fx={-180} fy={90} delay={0.68}>
        <FlashPair x={392} y={214} />
      </Fly>

      {/* Buku: sampul belakang (navy, senada topi Maha) dengan alas 3D */}
      <rect x="74" y="352" width="372" height="82" rx="16" fill="var(--maha-cap)" />
      <rect x="74" y="344" width="372" height="82" rx="16" fill="var(--maha-cap-band)" />

      {/* Maha muncul dari lipatan buku (rig: data-rig di dalam MahaFigure) */}
      <g clipPath="url(#hero-book-clip)">
        <g transform={MAHA_T}>
          <MahaFigure pose="wave" start={rigStartPose(1, BOOK_SETUP)} />
        </g>
      </g>

      {/* Halaman buku (di depan badan bawah Maha): tumpukan halaman tipis lalu halaman kiri & kanan yang melengkung */}
      <path fill="var(--maha-paper-line)" d="M260 360C220 346 150 338 90 348V410C150 402 220 408 260 420C300 408 370 402 430 410V348C370 338 300 346 260 360Z" />
      <path fill="#fff" d="M260 352C220 338 150 330 92 340V402C150 394 220 400 260 412Z" />
      <path fill="#fff" d="M260 352C300 338 370 330 428 340V402C370 394 300 400 260 412Z" />
      <path stroke="var(--maha-paper-line)" strokeWidth="2.5" strokeLinecap="round" d="M260 354V410" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Line x={116} y={358 + i * 14} w={i === 2 ? 70 : 104} rot={-3} />
          <Line x={290} y={352 + i * 14} w={i === 1 ? 74 : 104} rot={3} />
        </g>
      ))}
    </svg>
  );
}
