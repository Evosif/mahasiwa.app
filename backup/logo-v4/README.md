# Logo v4 (cadangan, 2026-09-28)

Maskot bulat oranye bertopi toga **berbadan penuh** (tangan kiri melambai, kaki kecil). Diganti versi kepala saja
supaya logo tidak kembar dengan maskot animasi di layar Chat (permintaan pemilik).

Cara mengembalikan: salin kelima file `.svg` di folder ini ke `public/` (menimpa yang baru), salin isi
`app-icon.tsx.txt` ke `src/lib/app-icon.tsx`, lalu naikkan angka `?v=` di `src/app/layout.tsx` (favicon & skrip
ikon tab) dan `src/components/Logo.tsx` supaya browser tidak memakai cache.
