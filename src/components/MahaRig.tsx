"use client";

import { useEffect, useRef } from "react";
import { createMahaRig, HELLO_SETUP, rigStartPose, type RigPart, type RigPose, type RigSetup } from "@/lib/maha-rig";
import { cn } from "@/lib/utils";
import { ARM_SETUP, cheerArm, MahaFigure, mouthD, tongueT, VIEW, type MahaPose } from "./MahaFlat";

/**
 * Maha yang "di-rig": bentuk sama persis dengan `MahaFlat`, tapi tiap bagian (`data-rig`) digerakkan per frame oleh
 * `createMahaRig` (src/lib/maha-rig.ts) lewat atribut `transform` SVG. Pose `wave` (Dashboard) memainkan adegan
 * `hello`; pose `profile` (Profil) adegan `profile` (naik, berpose di depan kamera tripod, dua kilat + kedip);
 * pose `painting` (cadangan easel) adegan `painting`; pose lain (`folder`, `exam`, `podium`, `flame`) adegan `pop`
 * yang singkat. Tanpa transform = pose akhir, jadi "Kurangi animasi" (data-motion="reduce") cukup mengosongkan
 * transform (aturan CSS `[data-rig]` di globals.css). Loop berhenti saat maskot tak terlihat / tab disembunyikan.
 */
export const rigSetup = (pose: MahaPose): RigSetup =>
  pose === "wave"
    ? HELLO_SETUP
    : { scene: pose === "profile" ? "profile" : pose === "painting" ? "painting" : "pop", ...ARM_SETUP[pose] };
const setupOf = rigSetup;

/**
 * Menjalankan rig Maha pada semua elemen `[data-rig]` di dalam `svgRef` (satu Maha per SVG). Dipakai `MahaRig` dan
 * adegan lain yang menggambar Maha di dalam SVG-nya sendiri (hero landing: `HeroScene`).
 * - `data-play` di SVG diisi "on" saat rig mulai berjalan pertama kali (animasi CSS benda di sekitar Maha bisa ikut
 *   mulai bersamaan), atau "still" bila tanpa animasi (Kurangi animasi / `stillOnPhone` di layar < 640px).
 * - `stillOnPhone`: di HP langsung pose akhir tanpa gerak (permintaan pemilik untuk maskot landing page di HP).
 * - `follow` = titik tengah wajah sebagai pecahan kotak SVG ({x, y} 0…1): mata menatap kursor (ala VTuber) setelah
 *   adegan masuk selesai. Hanya untuk penunjuk presisi (mouse), bukan layar sentuh.
 * Mengembalikan ref ke rig yang sedang berjalan (null saat diam), mis. untuk `nod()` saat pertanyaan Kenalan berganti.
 */
export function useMahaRig(
  svgRef: React.RefObject<SVGSVGElement | null>,
  setup: RigSetup,
  { stillOnPhone = false, startScale, follow }: { stillOnPhone?: boolean; startScale?: number; follow?: { x: number; y: number } } = {},
) {
  const rigRef = useRef<ReturnType<typeof createMahaRig> | null>(null);
  const followX = follow?.x;
  const followY = follow?.y;
  const scene = setup.scene;
  const armFrom = setup.armFrom;
  const pivotX = setup.armPivot.x;
  const pivotY = setup.armPivot.y;
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const parts: [RigPart, Element][] = [];
    svg.querySelectorAll<SVGGElement>("[data-rig]").forEach((el) => parts.push([el.dataset.rig as RigPart, el]));
    const shutLines = svg.querySelectorAll("[data-shut]");
    const joyLines = svg.querySelectorAll("[data-joy]");
    let wasJoy = false;
    // lengan sorak (adegan `wake`): satu lengan per sisi yang bentuknya di-morph tiap frame (path + dua ujung bulat)
    const cheerArms = Array.from(svg.querySelectorAll<SVGGElement>("[data-cheer-arm]"));
    let lastCheer = -1;
    const sparkEls = Array.from(svg.querySelectorAll("[data-spark]"));
    // senyum "gemoy" (hanya ada bila smile="happy"): path mulut di-morph, lapisan tinta/merah, lidah
    const mouthEls = Array.from(svg.querySelectorAll("[data-mouth]"));
    const mouthInk = svg.querySelector("[data-mouth-ink]");
    const mouthRed = svg.querySelector("[data-mouth-red]");
    const tongue = svg.querySelector("[data-tongue]");
    let lastMouth = -1;
    let wasShut = false;
    const apply = (p: Partial<RigPose>) => {
      for (const [k, el] of parts) {
        const tr = p[k];
        if (tr) el.setAttribute("transform", tr);
        else el.removeAttribute("transform");
      }
      if (!!p.shut !== wasShut) {
        wasShut = !!p.shut;
        shutLines.forEach((el) => el.setAttribute("visibility", wasShut ? "visible" : "hidden"));
      }
      const c = p.cheer ?? 0;
      if (cheerArms.length && c !== lastCheer) {
        lastCheer = c;
        for (const g of cheerArms) {
          const shape = cheerArm(c, g.dataset.cheerArm === "R" ? "R" : "L");
          const [path, a, b] = Array.from(g.children);
          path.setAttribute("d", shape.d);
          a.setAttribute("cx", String(shape.start.cx));
          a.setAttribute("cy", String(shape.start.cy));
          a.setAttribute("r", String(shape.start.r));
          b.setAttribute("cx", String(shape.end.cx));
          b.setAttribute("cy", String(shape.end.cy));
          b.setAttribute("r", String(shape.end.r));
        }
      }
      if (!!p.joy !== wasJoy) {
        wasJoy = !!p.joy;
        joyLines.forEach((el) => el.setAttribute("visibility", wasJoy ? "visible" : "hidden"));
      }
      // kilau kecil (sparkle): tampil hanya saat spring-nya aktif; reduce (tanpa sparks) = semua tersembunyi
      sparkEls.forEach((el, i) => el.setAttribute("visibility", p.sparks?.[i] ? "visible" : "hidden"));
      // tanpa nilai (diam / Kurangi animasi) = senyum terbuka penuh
      const m = p.mouth ?? 1;
      if (mouthEls.length && m !== lastMouth) {
        lastMouth = m;
        const d = mouthD(m);
        mouthEls.forEach((el) => el.setAttribute("d", d));
        const red = Math.min(1, Math.max(0, m * 1.6 - 0.15));
        mouthInk?.setAttribute("opacity", String(1 - red));
        mouthRed?.setAttribute("opacity", String(red));
        tongue?.setAttribute("transform", tongueT(m));
      }
    };
    const still = document.documentElement.dataset.motion === "reduce" || (stillOnPhone && window.matchMedia("(max-width: 639px)").matches);
    if (still) {
      apply({});
      svg.dataset.play = "still";
      return;
    }
    const rig = createMahaRig({
      startScale: startScale ?? (svg.getBoundingClientRect().width < 230 ? 1.55 : 1.85),
      setup: { scene, armFrom, armPivot: { x: pivotX, y: pivotY } },
    });
    apply(rig.pose());
    rigRef.current = rig;

    let raf = 0;
    let last = 0;
    let onScreen = true;
    const frame = (now: number) => {
      rig.step(last ? Math.min(0.05, (now - last) / 1000) : 0);
      last = now;
      apply(rig.pose());
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf) {
        last = 0;
        svg.dataset.play = "on";
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen && !document.hidden) start();
      else stop();
    });
    io.observe(svg);
    const onVisibility = () => (document.hidden ? stop() : onScreen && start());
    document.addEventListener("visibilitychange", onVisibility);
    // mata mengikuti kursor: arah dari wajah ke kursor, dinormalkan ±45% lebar/tinggi jendela
    const tracking = followX !== undefined && followY !== undefined && window.matchMedia("(pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      if (!onScreen || followX === undefined || followY === undefined) return;
      const r = svg.getBoundingClientRect();
      rig.lookAt((e.clientX - (r.left + r.width * followX)) / (window.innerWidth * 0.45), (e.clientY - (r.top + r.height * followY)) / (window.innerHeight * 0.45));
    };
    const onLeave = () => rig.lookAt(null);
    if (tracking) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      stop();
      rigRef.current = null;
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (tracking) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
    };
  }, [svgRef, scene, armFrom, pivotX, pivotY, stillOnPhone, startScale, followX, followY]);
  return rigRef;
}

export function MahaRig({
  pose = "wave",
  className,
  follow,
  stillOnPhone,
  smile,
}: {
  pose?: MahaPose;
  className?: string;
  /** `happy` = senyum "gemoy" (hero landing) */
  smile?: "happy";
  /** titik tengah wajah sebagai pecahan kotak SVG: mata mengikuti kursor (lihat useMahaRig) */
  follow?: { x: number; y: number };
  stillOnPhone?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  useMahaRig(svgRef, setupOf(pose), { follow, stillOnPhone });
  const crop = pose === "wave" ? "closeup" : "band";
  return (
    <svg ref={svgRef} viewBox={VIEW[pose][crop]} overflow="visible" className={className} aria-hidden>
      <MahaFigure pose={pose} crop={crop} start={rigStartPose(1.85, setupOf(pose))} smile={smile} />
    </svg>
  );
}

/** Maha di pojok kanan bawah pita jingga (Dashboard & pratinjau /maskot). Pita induknya harus `relative overflow-hidden`. */
export function MahaBandCorner() {
  return (
    <div aria-hidden className="pointer-events-none absolute -bottom-2.5 -right-4 w-[185px] sm:-bottom-3 sm:-right-1 sm:w-[250px] lg:right-1 lg:w-[320px]">
      <div className="origin-bottom-right -rotate-6">
        <MahaRig className="w-full" />
      </div>
    </div>
  );
}

/** Maha berpose di sisi kanan pita halaman (Mata Kuliah, Ujian), naik dari tepi bawah. Pita induknya `relative overflow-hidden`. */
export function MahaBandSide({ pose }: { pose: Exclude<MahaPose, "wave"> }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute",
        pose === "folder" || pose === "exam" ? "" : "-bottom-3 right-1 sm:right-4 lg:right-8",
        // podium lebih tinggi (balok di bawah), jadi sedikit lebih sempit supaya topinya tidak terpotong tepi atas pita.
        // Profil (kamera tripod) & lukis (easel) lebih lebar: panggung di samping badan.
        pose === "podium"
          ? "w-[112px] sm:w-[160px] lg:w-[176px]"
          : pose === "profile" || pose === "painting"
            ? "w-[134px] sm:w-[212px] lg:w-[240px]"
            : // Mata Kuliah & Ujian di HP: Maha besar seperti Dashboard (pemilik 2026-12-20); Leaderboard tetap
              pose === "folder"
              ? "-bottom-12 -right-4 w-[196px] sm:-bottom-3 sm:right-4 sm:w-[170px] lg:right-8 lg:w-[190px]"
              : pose === "exam"
                ? "-bottom-12 -right-14 w-[228px] sm:-bottom-3 sm:right-4 sm:w-[170px] lg:right-8 lg:w-[190px]"
              : "w-[124px] sm:w-[170px] lg:w-[190px]",
      )}
    >
      <MahaRig pose={pose} className="w-full" />
    </div>
  );
}
