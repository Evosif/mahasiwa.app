# Font lokal

File `.woff2` di folder ini dipakai lewat `next/font/local` (lihat `layout.tsx` dan `page.tsx`), bukan
`next/font/google`. Alasannya: Google Fonts sesekali mengembalikan URL font tanpa ekstensi
(`https://fonts.gstatic.com/l/font?kit=...&skey=...&v=...`), dan Turbopack di Next 16.3 gagal membacanya
(`next/font/google queries have exactly one entry`, lihat vercel/next.js#99114). Dengan file lokal, build dan
dev server tidak bergantung pada respons Google Fonts.

Semua diambil dari Google Fonts subset **latin** (lisensi SIL Open Font License 1.1):

| File | Font | Weight |
| --- | --- | --- |
| `poppins-300.woff2` ... `poppins-700.woff2` | Poppins (statis) | 300, 400, 500, 600, 700 |
| `quicksand-variable.woff2` | Quicksand (variabel) | 300–700 |
| `rubik-variable.woff2` | Rubik (variabel) | 400–900 |

Cara memperbarui: minta CSS `https://fonts.googleapis.com/css2?family=...&display=swap` dengan User-Agent
browser modern (Chrome 104+), ambil URL dari blok `/* latin */`, lalu unduh file `.woff2`-nya.
