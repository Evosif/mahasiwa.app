import Link from "next/link";
import { FileText, Loader2, Plus, TriangleAlert } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { LineInput } from "@/components/LineInput";
import { NewMaterialButton } from "@/components/NewMaterial";
import { Material } from "@/models/Material";

export const metadata = { title: "Materi Saya" };

export default async function MateriPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const filter: Record<string, unknown> = { userId: user._id };
  if (q) filter.title = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const materials = await Material.find(filter)
    .sort({ createdAt: -1 })
    .select("title subject status createdAt fileName")
    .lean();

  return (
    <>
      <PageHeader
        title="Materi"
        description="Semua materi kuliah yang sudah kamu upload — PDF, slide, dokumen, atau foto catatan."
        action={
          <NewMaterialButton className="btn-3d flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:brightness-105 sm:px-6">
            <Plus className="size-5" /> Materi Baru
          </NewMaterialButton>
        }
      />

      <form className="mb-4 mt-8">
        <LineInput
          name="q"
          aria-label="Cari materi"
          defaultValue={q}
          enterKeyHint="search"
          submitOnEnter
          placeholder="Cari materi…"
          className="w-full rounded-xl border border-line bg-card px-3 py-2 text-[16px] sm:text-sm outline-none focus:border-primary sm:w-72"
        />
      </form>

      {materials.length === 0 ? (
        <EmptyState pose={q ? "search" : "read"} title={q ? "Tidak ada materi yang cocok" : "Belum ada materi"}>
          Upload PDF, Word, PowerPoint, atau foto catatan untuk mulai.
        </EmptyState>
      ) : (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {materials.map((m) => (
            <Link
              key={String(m._id)}
              href={`/materi/${m._id}`}
              className="group rounded-2xl border border-line bg-card p-5 transition hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-2">
                <FileText className="size-6 shrink-0 text-accent" />
                {m.status === "processing" && (
                  <Badge tone="sun"><Loader2 className="size-3 animate-spin" /> Diproses</Badge>
                )}
                {m.status === "error" && (
                  <Badge tone="accent"><TriangleAlert className="size-3" /> Gagal</Badge>
                )}
              </div>
              <h3 className="mt-4 line-clamp-2 text-lg font-semibold leading-snug group-hover:text-primary">{m.title}</h3>
              <p className="mt-1 text-xs text-muted">
                {m.subject ? `${m.subject} · ` : ""}
                {formatDate(m.createdAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
