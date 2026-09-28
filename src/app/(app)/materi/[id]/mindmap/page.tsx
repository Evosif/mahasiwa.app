import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { leadText, splitChapters } from "@/lib/chapters";
import { outlineTree, type MindNode } from "@/lib/mindmap";
import { chapterHash } from "@/lib/study";
import { EmptyState } from "@/components/ui";
import { MindMap } from "@/models/MindMap";
import { SectionHeader } from "../SectionHeader";
import { MindMapPanel } from "./MindMapPanel";

export const metadata = { title: "Mind Map" };

export default async function MaterialMindMapPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ bab?: string; mode?: string }> }) {
  const { id } = await params;
  const { bab, mode } = await searchParams;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:mindmap");
  const { intro, chapters } = splitChapters(m.summary ?? "");
  const saved = await MindMap.find({ materialId: id, userId: user._id }).select("chapter hash tree").lean();

  const data = chapters.map((c, i) => {
    const s = saved.find((x) => x.chapter === i);
    return {
      title: c.title,
      // Peta dari subjudul catatan: cabang peta Ringkasan & cadangan bila AI gagal
      outline: outlineTree(c.title, c.body),
      tree: (s?.tree as MindNode | undefined) ?? null,
      stale: !!s && s.hash !== chapterHash(c),
    };
  });
  const n = Number(bab);
  const initial = Number.isInteger(n) && n >= 1 && n <= chapters.length ? n - 1 : -1;

  return (
    <div className="mx-auto max-w-[1100px]">
      {/* Kepala halaman (judul, kembali, pilih bab) ada di MindMapPanel supaya peta pas satu layar */}
      {chapters.length === 0 ? (
        <>
          <SectionHeader id={id} material={m.title} title="Mind Map" description="Lihat alur tiap bab dalam satu peta konsep interaktif." />
          <EmptyState pose="think" title="Belum ada bab">Ringkasan materi ini kosong, jadi belum ada yang bisa dipetakan.</EmptyState>
        </>
      ) : (
        <MindMapPanel id={id} material={m.title} intro={leadText(intro, 220) || leadText(chapters[0].body, 220)} chapters={data} initial={initial} initialMode={mode === "daftar" ? "daftar" : "peta"} />
      )}
    </div>
  );
}
