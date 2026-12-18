import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { MahaFlat } from "@/components/MahaFlat";
import { RigDemo } from "./RigDemo";

export const metadata = { title: "Maskot", robots: { index: false } };

const SIZES = [160, 96, 64, 40];

/** Pratinjau maskot Maha v7 seluruh badan (tidak ada di menu; untuk meninjau desain maskot). */
export default async function MaskotPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Maskot Maha" description="Maha seluruh badan di berbagai latar dan ukuran." />

      <div className="stagger grid gap-5 sm:grid-cols-2">
        <section className="flex flex-col items-center rounded-3xl border-2 border-line bg-card px-6 pb-6 pt-8">
          <MahaFlat title="Maha" className="w-[240px] max-w-full sm:w-[280px]" />
          <p className="mt-4 text-sm text-muted">Di atas kartu</p>
        </section>
        <section className="flex flex-col items-center rounded-3xl bg-primary px-6 pb-6 pt-8 text-on-primary">
          <MahaFlat className="w-[240px] max-w-full sm:w-[280px]" />
          <p className="mt-4 text-sm text-white/90">Di atas pita jingga</p>
        </section>
      </div>

      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "80ms" }}>
        <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Animasi masuk Dashboard</h2>
        <RigDemo />
      </section>

      <section className="fade-up mt-5 rounded-3xl border-2 border-line bg-card p-6" style={{ animationDelay: "120ms" }}>
        <h2 className="font-sans text-[13px] font-semibold uppercase tracking-wide text-muted">Ukuran</h2>
        <div className="mt-5 flex flex-wrap items-end gap-8">
          {SIZES.map((s) => (
            <figure key={s} className="flex flex-col items-center gap-2">
              <MahaFlat className="shrink-0" style={{ width: s }} />
              <figcaption className="tabular text-xs text-muted">{s}px</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
