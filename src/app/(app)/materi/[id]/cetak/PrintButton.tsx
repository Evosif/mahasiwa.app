"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} className="h-11 shrink-0 rounded-2xl">
      <Printer className="size-4" /> Simpan PDF
    </Button>
  );
}
