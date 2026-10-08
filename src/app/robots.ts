import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Hanya halaman publik yang boleh diindeks; isi aplikasi, admin, API, dan catatan yang dibagikan tidak.
 *  `/onboarding` TIDAK di blokir di sini: ia memakai `robots: noindex` di metadatanya sendiri — kalau
 *  di blokir robots.txt, Google tidak bisa membaca noindex-nya dan URL telanjang tetap bisa muncul di hasil. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/privasi", "/ketentuan", "/register", "/login"], disallow: ["/api/", "/admin", "/b/"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
