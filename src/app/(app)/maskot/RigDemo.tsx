"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { MahaBandCorner, MahaBandSide } from "@/components/MahaRig";

/** Pratinjau animasi masuk tiap pita (Dashboard, Mata Kuliah, Ujian, Leaderboard); putar ulang = memasang ulang rig dari awal. */
export function RigDemo() {
  const [run, setRun] = useState(0);
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandCorner key={run} />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Dashboard · menyapa</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="folder" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Mata Kuliah · memeluk map</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="exam" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Ujian · mengangkat lembar ujian</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="podium" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Leaderboard · bersandar di podium</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="flame" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Streak · menjaga api di telapak tangan</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="profile" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Profil · berpose di depan kamera tripod</figcaption>
        </figure>
        <figure>
          <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
            <MahaBandSide key={run} pose="painting" />
          </div>
          <figcaption className="mt-2 text-sm text-muted">Lukis (cadangan) · easel & lukisan abstrak</figcaption>
        </figure>
      </div>
      <Button variant="secondary" className="mt-3" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw className="size-4" /> Putar ulang
      </Button>
    </div>
  );
}
