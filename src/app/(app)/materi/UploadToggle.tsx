"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui";
import { UploadForm } from "@/components/UploadForm";

export function UploadToggle({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  if (!open)
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" /> Upload materi baru
      </Button>
    );
  return <UploadForm />;
}
