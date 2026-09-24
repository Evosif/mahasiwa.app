import Link from "next/link";
import { ArrowLeft, FolderOpen, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { cn, timeAgo } from "@/lib/utils";
import { EmptyState, PageHeader } from "@/components/ui";
import { NewMaterialButton } from "@/components/NewMaterial";
import { Material } from "@/models/Material";
import { MaterialGrid, type MaterialCard } from "../dashboard/MaterialGrid";

export const metadata = { title: "Mata Kuliah" };

const TONES = [
  "bg-primary-soft text-primary",
  "bg-info-soft text-info",
  "bg-success-soft text-success",
  "bg-sun-soft text-sun",
  "bg-danger-soft text-danger",
];
const NONE = "Tanpa mata kuliah";

function tone(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export default async function MataKuliahPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const user = await requireUser();
  const { s } = await searchParams;
  const materials = await Material.find({ userId: user._id }).sort({ createdAt: -1 }).select("title subject status createdAt fileName mimeType summary").lean();

  if (s !== undefined) {
    const list = materials.filter((m) => (m.subject || NONE) === s);
    const cards: MaterialCard[] = list.map((m) => ({
      id: String(m._id),
      title: m.title,
      subject: m.subject || "",
      type: !m.fileName ? "Teks" : m.mimeType?.startsWith("image/") ? "Foto" : "Dokumen",
      status: m.status,
      snippet: (m.summary ?? "").replace(/^#+\s.*$/gm, "").replace(/[*_`>#|-]/g, "").replace(/\s+/g, " ").trim().slice(0, 150),
      chapters: (m.summary?.match(/^##\s/gm) ?? []).length,
      createdAt: new Date(m.createdAt).toISOString(),
    }));
    return (
      <>
        <Link href="/mata-kuliah" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Semua mata kuliah
        </Link>
        <PageHeader title={s} description={`${list.length} materi`} />
        <MaterialGrid items={cards} />
      </>
    );
  }

  const groups = new Map<string, { count: number; last: Date; ready: number }>();
  for (const m of materials) {
    const key = m.subject || NONE;
    const g = groups.get(key) ?? { count: 0, last: m.createdAt, ready: 0 };
    g.count++;
    if (m.status === "ready") g.ready++;
    if (m.createdAt > g.last) g.last = m.createdAt;
    groups.set(key, g);
  }
  const list = [...groups.entries()].sort((a, b) => (a[0] === NONE ? 1 : b[0] === NONE ? -1 : a[0].localeCompare(b[0])));

  return (
    <>
      <PageHeader
        title="Mata Kuliah"
        description="Materimu dikelompokkan per mata kuliah. Atur mata kuliah sebuah materi lewat tab Pengaturan di halaman materi."
        action={
          <NewMaterialButton className="btn-3d flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary">
            <Plus className="size-4" /> Materi Baru
          </NewMaterialButton>
        }
      />
      {list.length === 0 ? (
        <EmptyState icon={<FolderOpen />} title="Belum ada materi">
          Saat upload, isi kolom mata kuliah agar materi otomatis masuk ke foldernya.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map(([name, g]) => (
            <Link
              key={name}
              href={`/mata-kuliah?s=${encodeURIComponent(name)}`}
              className="group rounded-2xl border border-line bg-card p-5 transition hover:border-primary/50 hover:shadow-lg hover:shadow-black/5"
            >
              <div className="flex items-center gap-4">
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl text-lg font-bold", name === NONE ? "bg-raised text-muted" : tone(name))}>
                  {name === NONE ? <FolderOpen className="size-5" /> : name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold group-hover:text-primary">{name}</p>
                  <p className="text-sm text-muted">
                    {g.count} materi · diperbarui {timeAgo(g.last)}
                  </p>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(g.ready / g.count) * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted">{g.ready} dari {g.count} siap dipelajari</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
