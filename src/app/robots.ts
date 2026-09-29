import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Hanya halaman publik yang boleh diindeks; isi aplikasi, admin, API, dan catatan yang dibagikan tidak. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/privasi", "/ketentuan", "/register", "/login"], disallow: ["/api/", "/admin", "/b/", "/onboarding"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
