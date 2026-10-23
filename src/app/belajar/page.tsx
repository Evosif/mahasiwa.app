import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Panduan Belajar untuk Mahasiswa",
  description:
    "Panduan belajar untuk mahasiswa: cara belajar efektif untuk UTS/UAS, membuat catatan kuliah, prediksi soal ujian, cara fokus belajar, mengingat materi lebih lama, dan belajar semalam sebelum ujian.",
  alternates: { canonical: "/belajar" },
};

/** Halaman daftar panduan (/belajar). Gaya sama dengan daftar artikel Pusat Bantuan: baris tanpa kartu, garis tipis. */
export default function BelajarHome() {
  return (
    <div className="fade-up mx-auto max-w-3xl px-4 pt-4 sm:px-6 sm:pt-10">
      <header className="border-b border-line pb-6 sm:pb-8">
        <h1 className="text-[28px] font-bold leading-tight sm:text-[34px]">Panduan Belajar</h1>
        <p className="mt-2.5 text-[16px] leading-relaxed text-muted sm:text-[17px]">
          Cara belajar yang terbukti berhasil untuk mahasiswa — singkat, tanpa mitos, dan langsung bisa dipraktikkan.
        </p>
      </header>

      <ul className="divide-y divide-line border-b border-line">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/belajar/${g.slug}`} className="group flex items-start gap-4 py-5">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold leading-snug transition-colors group-hover:text-primary">{g.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{g.desc}</span>
              </span>
              <ArrowRight className="mt-1.5 size-4 shrink-0 text-muted transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
