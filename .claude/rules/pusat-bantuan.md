---
paths:
  - "src/app/bantuan/**"
  - "src/lib/help.ts"
---

# Help Center (/bantuan)

> Moved out of `AGENTS.md` (2026-09-30); project-wide rules stay there.

- **What it is:** `/bantuan` (2026-09-29; replaced the "Bantuan belajar" popup in the sidebar) is a public page without a sidebar. It works without an account: `/bantuan` and `/bantuan/*` are in `PUBLIC` in `src/proxy.ts` and in the sitemap.
- **Deliberately plain, like documentation.** The first version was **rejected** ("slop", "no need for cards and badges"): category tiles with colored icons, article cards, a "Pusat Bantuan" badge in the header, a "Sering dicari" pill, glow blobs, an orange contact box, "N menit baca" labels. Do not bring them back.
- **Header:** `HelpHeader` = **the landing page header component** (`LandingNav` with props `links` / `home` / `theme`; 2026-10-04, owner: "the navbar is buggy, make it the same as the landing page"). Logo; links Memulai / Materi / Latihan / Akun in the middle (from `lg`); theme button; Masuk/Dashboard. A transparent full-width bar at the top that becomes a glass capsule on scroll.
  - The old self-made header (a `bg-card/95` pill) was dropped: its capsule margin leaked into the sticky header and the blur sat on an element whose size was being transitioned. **Do not build a separate header again.**
  - Because the capsule ends 90px below the top edge, sticky category titles and the side list use `top-28`, and sections with ids use `scroll-mt-28`.
- **Index page:** title "Ada yang bisa kami bantu?" + search box (searches title, summary, keywords, body; `?q=`). Each category = title on the left + a **text list separated by thin lines** on the right (`ArticleRow` / `ArticleList` in `ui.tsx`; hover: orange title + arrow).
- **Article page** `/bantuan/[slug]`: breadcrumbs, title, Markdown body `ArticleBody` (numbered list = circled steps `.help-prose`; `>` = note with an orange left border; `> **Penting:**` = yellow line); a list of same-category articles on the right on desktop; "Baca juga" as a list; plus "Panduan belajar terkait" (added 2026-10-12, SEO cross-links: auto-derived from `GUIDES[].help` in `src/lib/guides.ts`; hidden when no guide mentions the article). A `BreadcrumbList` JSON-LD (Pusat Bantuan → article; the category is only an anchor, not its own URL) is rendered inline with the CSP nonce, same pattern as the landing page (2026-10-08).
- **"Masih butuh bantuan?"** section has no box: email `CONTACT_EMAIL`; without it, point to "Laporkan kesalahan".
- **Content** lives entirely in `src/lib/help.ts`. **Whenever you add, change, or remove a feature, update the articles that cover it** (limits, button labels, flow) so help never misleads.
