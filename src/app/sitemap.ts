import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { HELP_ARTICLES } from "@/lib/help";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/register`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/onboarding`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/bantuan`, changeFrequency: "monthly", priority: 0.6 },
    ...HELP_ARTICLES.map((a) => ({ url: `${base}/bantuan/${a.slug}`, changeFrequency: "monthly" as const, priority: 0.4 })),
    { url: `${base}/privasi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/ketentuan`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
