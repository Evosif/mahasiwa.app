import { TOOLS } from "@/lib/english";
import { PageHeader } from "@/components/ui";
import { Tools } from "./Tools";

export const metadata = { title: "Alat AI" };

export default function AlatPage() {
  return (
    <>
      <PageHeader
        title="Alat AI"
        description="Parafrase, cek ejaan & grammar, terjemah, buat sitasi (APA, MLA, IEEE), dan ringkas bacaan — hasil dalam hitungan detik."
      />
      <Tools tools={Object.entries(TOOLS).map(([key, t]) => ({ key, label: t.label, placeholder: t.placeholder }))} />
    </>
  );
}
