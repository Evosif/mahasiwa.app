import Link from "next/link";
import { Presentation as PresentationIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { EmptyState, PageHeader } from "@/components/ui";
import { Material } from "@/models/Material";
import { Presentation } from "@/models/Presentation";
import { NewPresentationForm } from "./NewPresentationForm";

export const metadata = { title: "AI Presentasi" };

export default async function PresentasiPage({ searchParams }: { searchParams: Promise<{ materialId?: string }> }) {
  const user = await requireUser();
  const { materialId } = await searchParams;
  const [materials, decks] = await Promise.all([
    Material.find({ userId: user._id, status: "ready" }).sort({ createdAt: -1 }).select("title").lean(),
    Presentation.find({ userId: user._id }).sort({ createdAt: -1 }).select("title slides theme createdAt").lean(),
  ]);

  return (
    <>
      <PageHeader title="Presentasi" description="Buat slide presentasi dari topik atau materi kuliahmu, lengkap dengan catatan pembicara." />
      <NewPresentationForm
        materials={materials.map((m) => ({ id: String(m._id), title: m.title }))}
        defaultMaterialId={materialId}
      />
      <h2 className="mb-3 mt-8 font-bold">Presentasi saya</h2>
      {decks.length === 0 ? (
        <EmptyState icon={<PresentationIcon className="size-10" />} title="Belum ada presentasi" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d) => (
            <Link key={String(d._id)} href={`/presentasi/${d._id}`} className="rounded-2xl border bg-card p-5 hover:border-primary/50">
              <PresentationIcon className="size-7 text-primary" />
              <p className="mt-3 line-clamp-2 font-bold">{d.title}</p>
              <p className="mt-1 text-xs text-muted">
                {d.slides.length} slide · {formatDate(d.createdAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
