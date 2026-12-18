"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { MahaBandCorner } from "@/components/MahaRig";

/** Pratinjau animasi masuk Dashboard dengan tombol putar ulang (memasang ulang rig = adegan mulai dari awal). */
export function RigDemo() {
  const [run, setRun] = useState(0);
  return (
    <div>
      <div className="relative h-[236px] overflow-hidden rounded-[28px] bg-primary sm:h-[250px]">
        <MahaBandCorner key={run} />
      </div>
      <Button variant="secondary" className="mt-3" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw className="size-4" /> Putar ulang
      </Button>
    </div>
  );
}
