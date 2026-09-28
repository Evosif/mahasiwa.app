import { Types } from "mongoose";
import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { summaryHash } from "@/lib/study";
import { Material } from "@/models/Material";
import { SectionHeader } from "../SectionHeader";
import { SheetPanel } from "./SheetPanel";

export const metadata = { title: "Ringkasan Kilat" };

export default async function CheatSheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:ringkasan");
  // Dibaca lewat driver (field baru bisa belum dikenal schema server dev)
  const raw = await Material.collection.findOne({ _id: new Types.ObjectId(id) }, { projection: { cheatSheet: 1 } });
  const saved = raw?.cheatSheet as { hash?: string; md?: string } | undefined;

  return (
    <div className="print-doc mx-auto max-w-3xl">
      <SectionHeader
        id={id}
        material={m.title}
        title="Ringkasan Kilat"
        description="Inti tiap bab dalam satu halaman untuk dibaca malam sebelum ujian. Bisa dicetak."
      />
      <SheetPanel id={id} title={m.title} initial={saved?.md ?? ""} stale={!!saved?.md && saved.hash !== summaryHash(m.summary ?? "")} />
    </div>
  );
}
