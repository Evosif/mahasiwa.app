import Link from "next/link";
import { ChevronRight, FileText, Loader2, Plus, TriangleAlert } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDate, groupBy } from "@/lib/utils";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { LineInput } from "@/components/LineInput";
import { NewMaterialButton } from "@/components/NewMaterial";
import { FlatIcon } from "@/components/FlatIcon";
import { Material } from "@/models/Material";

export const metadata = { title: "Materi Saya" };

export default async function MateriPage({ searchParams }: { searchParams: Promise<{ q?: string; v?: string }> }) {
  const user = await requireUser();
  // VARIAN SEMENTARA: ?v=2 = dikelompokkan per mata kuliah di HP (untuk dibandingkan pemilik)
  const { q, v } = await searchParams;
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
        description="Semua materi kuliah yang sudah kamu upload: PDF, slide, dokumen, atau foto catatan."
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
        <>
        {v === "2" && (
          // varian 2: dikelompokkan per mata kuliah, label kecil di atas tiap kelompok
          <div className="fade-up space-y-6 sm:hidden">
            {groupBy(materials, (m) => m.subject || "Tanpa mata kuliah").map(([subject, group]) => (
              <section key={subject}>
                <h2 className="mb-2 flex items-baseline justify-between px-1 text-[12.5px] font-bold uppercase tracking-[0.08em] text-muted">
                  <span className="truncate">{subject}</span>
                  <span className="tabular shrink-0 font-semibold normal-case tracking-normal">{group.length}</span>
                </h2>
                <div className="overflow-hidden rounded-3xl border-2 border-line bg-card divide-y-2 divide-line">
                  {group.map((m) => (
                    <Link key={String(m._id)} href={`/materi/${m._id}`} className="flex min-h-[64px] items-center gap-3 px-4 py-2.5 transition-colors active:bg-raised">
                      {m.status === "processing" ? (
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sun-soft text-sun">
                          <Loader2 className="size-5 animate-spin" />
                        </span>
                      ) : m.status === "error" ? (
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-danger-soft text-danger">
                          <TriangleAlert className="size-5" />
                        </span>
                      ) : (
                        <FlatIcon name="doc" className="size-10" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold text-ink">{m.title}</span>
                        <span className="block truncate text-[13px] text-muted">
                          {m.status === "processing" ? "Diproses · " : m.status === "error" ? "Gagal · " : ""}
                          
                          {formatDate(m.createdAt)}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-muted" />
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {/* HP: baris ringkas dalam satu kartu (kartu tinggi satu per baris terasa panjang digulir); sm+: grid kartu */}
        <div className={`fade-up overflow-hidden rounded-3xl border-2 border-line bg-card divide-y-2 divide-line sm:hidden ${v === "2" ? "hidden" : ""}`}>
          {materials.map((m) => (
            <Link key={String(m._id)} href={`/materi/${m._id}`} className="flex min-h-[64px] items-center gap-3 px-4 py-2.5 transition-colors active:bg-raised">
              {m.status === "processing" ? (
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sun-soft text-sun">
                  <Loader2 className="size-5 animate-spin" />
                </span>
              ) : m.status === "error" ? (
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-danger-soft text-danger">
                  <TriangleAlert className="size-5" />
                </span>
              ) : (
                <FlatIcon name="doc" className="size-10" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-ink">{m.title}</span>
                <span className="block truncate text-[13px] text-muted">
                  {m.status === "processing" ? "Diproses · " : m.status === "error" ? "Gagal · " : ""}
                  {m.subject ? `${m.subject} · ` : ""}
                  {formatDate(m.createdAt)}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" />
            </Link>
          ))}
        </div>
        <div className="stagger hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3">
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
        </>
      )}
    </>
  );
}
