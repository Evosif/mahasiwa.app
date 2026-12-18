"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { MahaBandCorner, MahaBandSide } from "@/components/MahaRig";

/** Pratinjau animasi masuk tiap pita (Dashboard, Mata Kuliah, Ujian); putar ulang = memasang ulang rig dari awal. */
export function RigDemo() {
  const [run, setRun] = useState(0);
  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr]">
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandCorner key={run} />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Dashboard · menyapa</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-band-blue sm:h-[250px]">
            <MahaBandSide key={run} pose="folder" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Mata Kuliah · memeluk map</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-band-green sm:h-[250px]">
            <MahaBandSide key={run} pose="exam" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Ujian · mengangkat lembar ujian</figcaption>
        </figure>
      </div>
      <Button variant="secondary" className="mt-3" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw className="size-4" /> Putar ulang
      </Button>
    </div>
  );
}
