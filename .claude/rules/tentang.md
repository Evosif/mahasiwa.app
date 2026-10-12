---
paths:
  - "src/app/tentang/**"
---

# Tentang (/tentang)

Halaman publik tentang aplikasi dan pendirinya (2026-10-12, permintaan pemilik untuk personal branding / SEO: "Muhammad Adiyaksa", "founder", "Palangka Raya").

- **Kerangka:** halaman tunggal `page.tsx` dengan frame inline (LandingNav + kaki sederhana) — pola sama dengan layout `/belajar`, tanpa sidebar.
- **Isi:** markdown statis di `BODY` di-render lewat `ArticleBody` (dipakai ulang dari Pusat Bantuan). Jangan sebut nama vendor/model/teknologi (AGENTS.md §10); tautan ke reelva.me diperbolehkan (proyek pemilik).
- **JSON-LD:** AboutPage + Person (Muhammad Adiyaksa, alumniOf UIN Palangka Raya, Palangka Raya) + dua Organization (mahasiswa.app, reelva.me) dengan `founder` menunjuk Person. Nonce CSP dari header `x-nonce`.
- **Dedikasi halus "Untuk U.K."** di kaki artikel: sengaja hanya inisial, jangan tulis nama lengkapnya.
- Halaman publik: terdaftar di `PUBLIC` di `src/proxy.ts`, `alternates.canonical` di metadata, dan `src/app/sitemap.ts`; tautan "Tentang" ada di kaki `/bantuan`, `/belajar`, dan halaman legal. Footer landing TIDAK boleh disentuh.
