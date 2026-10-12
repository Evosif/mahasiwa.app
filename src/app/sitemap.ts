import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { HELP_ARTICLES } from "@/lib/help";
import { GUIDES } from "@/lib/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  // Terakhir berubah = saat deploy (halaman statis dibangun ulang tiap rilis).
  const now = new Date();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1, lastModified: now },
    { url: `${base}/register`, changeFrequency: "monthly", priority: 0.8, lastModified: now },
    { url: `${base}/login`, changeFrequency: "monthly", priority: 0.6, lastModified: now },
    { url: `${base}/belajar`, changeFrequency: "monthly", priority: 0.6, lastModified: now },
    { url: `${base}/tentang`, changeFrequency: "monthly", priority: 0.4, lastModified: now },
    // Panduan belajar (konten SEO); tanggalnya dari data, bukan tanggal deploy
    ...GUIDES.map((g) => ({
      url: `${base}/belajar/${g.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
      lastModified: new Date(g.updated + "T00:00:00Z"),
    })),
    { url: `${base}/bantuan`, changeFrequency: "monthly", priority: 0.6, lastModified: now },
    ...HELP_ARTICLES.map((a) => ({ url: `${base}/bantuan/${a.slug}`, changeFrequency: "monthly" as const, priority: 0.4, lastModified: now })),
    { url: `${base}/privasi`, changeFrequency: "yearly", priority: 0.3, lastModified: now },
    { url: `${base}/ketentuan`, changeFrequency: "yearly", priority: 0.3, lastModified: now },
  ];
}
