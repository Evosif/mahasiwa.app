"use client";

import { useRouter } from "next/navigation";
import { FileDown, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { api } from "@/lib/fetcher";

/** Unduh sebagai .doc (HTML yang dibuka Word), cetak/PDF, atau hapus. */
export function PlanActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();

  function downloadDoc() {
    const html = document.getElementById("plan-content")?.innerHTML ?? "";
    const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.4}h1{font-size:18pt}h2{font-size:14pt;margin-top:18pt}h3{font-size:12pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4pt;vertical-align:top}th{background:#eee}</style></head><body>${html}</body></html>`;
    const url = URL.createObjectURL(new Blob(["﻿", doc], { type: "application/msword" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 80) || "modul-ajar"}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => window.print()}>
        <Printer className="size-4" /> Cetak / PDF
      </Button>
      <Button onClick={downloadDoc}>
        <FileDown className="size-4" /> Unduh .doc
      </Button>
      <Button
        variant="ghost"
        aria-label="Hapus"
        onClick={async () => {
          if (!confirm("Hapus modul ajar ini?")) return;
          await api(`/api/lesson-plans/${id}`, { method: "DELETE" });
          router.push("/modul-ajar");
          router.refresh();
        }}
      >
        <Trash2 className="size-4 text-danger" />
      </Button>
    </div>
  );
}
