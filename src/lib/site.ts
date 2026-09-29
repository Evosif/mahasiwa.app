/** Alamat publik situs untuk metadata/sitemap (APP_URL). Tanpa APP_URL (pengembangan) memakai localhost. */
export const siteUrl = () => (process.env.APP_URL?.trim().replace(/\/+$/, "") || "http://localhost:3000");
