"use client";

import { useEffect, useId, useRef } from "react";
import { createMahaRig, LID_TRAVEL, rigStartPose, type RigPart, type RigPose } from "@/lib/maha-rig";
import { ARM_REST, ARM_WAVE_CLOSE, BODY_PATH, EYE_Y, EYES, LEG_BACK, LEG_FRONT, Limb, VIEW } from "./MahaFlat";

/**
 * Maha close-up yang "di-rig" (Dashboard): bentuk sama persis dengan `MahaFlat crop="closeup"`, tapi tiap bagian
 * (`data-rig`) digerakkan per frame oleh `createMahaRig` (src/lib/maha-rig.ts) lewat atribut `transform` SVG.
 * Tanpa transform = pose akhir, jadi "Kurangi animasi" (data-motion="reduce") cukup mengosongkan transform
 * (lihat aturan CSS `[data-rig]` di globals.css). Loop berhenti saat maskot tak terlihat / tab disembunyikan.
 */
const START = rigStartPose(1.85);

/** Kelopak (digambar di atas mata saat terbuka, menyapu turun sejauh LID_TRAVEL saat kedip) + garis tepinya. */
const lidPath = (cx: number) => {
  const y = 112 - LID_TRAVEL;
  return { fill: `M${cx - 22} ${y - 80}H${cx + 22}V${y}Q${cx} ${y + 16} ${cx - 22} ${y}Z`, edge: `M${cx - 22} ${y}Q${cx} ${y + 16} ${cx + 22} ${y}` };
};

export function MahaRig({ className }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const parts: [RigPart, Element][] = [];
    svg.querySelectorAll<SVGGElement>("[data-rig]").forEach((el) => parts.push([el.dataset.rig as RigPart, el]));
    const apply = (pose: Partial<RigPose>) => {
      for (const [k, el] of parts) {
        const tr = pose[k];
        if (tr) el.setAttribute("transform", tr);
        else el.removeAttribute("transform");
      }
    };
    if (document.documentElement.dataset.motion === "reduce") {
      apply({});
      return;
    }
    const rig = createMahaRig({ startScale: svg.getBoundingClientRect().width < 230 ? 1.55 : 1.85 });
    apply(rig.pose());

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
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <svg ref={svgRef} viewBox={VIEW.closeup} overflow="visible" className={className} aria-hidden>
      <defs>
        {EYES.map((e) => (
          <clipPath key={e.cx} id={`${uid}-eye-${e.cx}`}>
            <ellipse cx={e.cx} cy={EYE_Y} rx="18" ry="19.5" />
          </clipPath>
        ))}
      </defs>
      <g data-rig="root" transform={START.root}>
        <g transform="rotate(-4 102 200)">
          <g data-rig="body">
            <Limb shape={ARM_REST} fill="var(--maha-shade)" />
            <Limb shape={LEG_BACK} fill="var(--maha-shade)" />
            <Limb shape={LEG_FRONT} fill="var(--maha-body)" />
            <g data-rig="earL">
              <g transform="rotate(-14 56 64)">
                <ellipse cx="56" cy="64" rx="16" ry="17" fill="var(--maha-body)" />
                <ellipse cx="56" cy="64" rx="7.6" ry="8.6" fill="var(--maha-cream)" />
              </g>
            </g>
            <g data-rig="earR">
              <g transform="rotate(16 149 61)">
                <ellipse cx="149" cy="61" rx="15" ry="16" fill="var(--maha-shade)" />
                <ellipse cx="149" cy="61" rx="7.2" ry="8.2" fill="var(--maha-cream)" />
              </g>
            </g>
            <path d={BODY_PATH} transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
            {/* tangan menyapa: menggantung di balik perut lalu terangkat & melambai (berputar di bahu) */}
            <g data-rig="arm" transform={START.arm}>
              <Limb shape={ARM_WAVE_CLOSE} fill="var(--maha-body)" />
            </g>
            <ellipse cx="103" cy="160" rx="30" ry="18" transform="rotate(-3 103 160)" fill="var(--maha-cream)" />
            <g data-rig="face">
              {EYES.map((e) => {
                const lid = lidPath(e.cx);
                return (
                  <g key={e.cx}>
                    <ellipse cx={e.cx} cy={EYE_Y} rx="17" ry="18.5" fill="#fff" />
                    <g data-rig="pupil">
                      <ellipse cx={e.px} cy={EYE_Y + 3} rx="7.2" ry="10.5" fill="var(--maha-ink)" />
                      <circle cx={e.px - 5.2} cy={EYE_Y - 6.2} r="4.4" fill="#fff" />
                    </g>
                    <g clipPath={`url(#${uid}-eye-${e.cx})`}>
                      <g data-rig="lid">
                        <path d={lid.fill} fill="var(--maha-body)" />
                        <path d={lid.edge} fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
                      </g>
                    </g>
                  </g>
                );
              })}
              <path d="M96 126q6 5.1 12 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
            </g>
            <g data-rig="cap">
              <g transform="rotate(-8 104 40)">
                <path fill="var(--maha-cap-band)" d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z" />
                <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
                <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M104 36 140 40" />
                <g data-rig="tassel">
                  <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M140 40v16" />
                  <rect x="135" y="54" width="10" height="11" rx="3" fill="var(--flat-amber)" />
                </g>
                <circle cx="104" cy="36" r="4.2" fill="var(--flat-amber)" />
              </g>
            </g>
          </g>
        </g>
      </g>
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
