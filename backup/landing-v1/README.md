# Landing page v1 (cadangan, 2026-09-29)

Landing lama: banner oranye di atas, hero tengah "Materi Numpuk? Deadline Mepet? Beresin Kuliahmu Lebih Cepat" + pratinjau
aplikasi gelap (tiruan macOS, warna hardcode) dengan 3 kartu melayang (`.float`), bagian "Kamu nggak sendirian", "Cara kerja"
3 kartu, 6 kartu fitur, FAQ, CTA, kaki halaman. Sudah termasuk tautan Pusat Bantuan (`/bantuan`) di FAQ dan kaki halaman.

Kenapa diganti: pemilik minta redesain landing page agar lebih baik. Landing baru memimpin dengan "paham, bukan hafal"
dan "siap UTS/UAS", memakai tiruan tampilan aplikasi asli (token warna, terang & gelap), demo interaktif, dan JSON-LD.

Cara mengembalikan: salin `src/app/page.tsx.txt` ke `src/app/page.tsx` (tanpa `.txt`). Kelas `.hero-glow`, `.hero-mark`, dan `.float`
yang dipakainya sudah dihapus dari `globals.css` (2026-10-02); tempel kembali dari `backup/landing-v2/landing.css.txt`. Komponen di
`src/components/landing/` boleh dihapus setelah itu.
