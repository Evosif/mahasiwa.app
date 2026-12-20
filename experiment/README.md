# Maha — maskot oranye bertopi toga

Ilustrasi SVG maskot **Maha**: bentuk bulat-nendang (kapsul/airdrop), **flat penuh tanpa
gradasi/shading**, perut krem, topi toga biru navy, pipi, dan pose melambai — seperti
referensi moodboard (flat 2–3 warna per objek, tanpa gradient).

## File

| File | Keterangan |
| --- | --- |
| `maha.svg` | SVG utama (viewBox 0 0 512 512, tanpa latar, flat) |
| `renders/final_flat_1024.png` | Pratinjau PNG 1024 px |
| `renders/compare_flat_v2.png` | Perbandingan dengan referensi moodboard |
| `iterations/` | Arsip iterasi desain (v1–v11 bergradasi, lalu flatV1–flatV2) |
| `refs/` | Referensi moodboard yang diunduh |
| `tools/` | Skrip render & pembanding (Playwright + Chrome) |

## Palet (flat, semua solid)

| Bagian | Warna |
| --- | --- |
| Badan, tangan kiri | `#FF9A1F` |
| Tangan kanan & kaki (sedikit lebih gelap, seperti referensi) | `#F58A12` |
| Perut | `#FFEBC4` |
| Pipi | `#FF6A2C` |
| Topi toga (atas / pita / sisi tebal) | `#33509A` / `#3E5AAC` / `#1C2A54` |
| Kancing, tali, rumbai | `#FFC544`, tekstur rumbai `#E39B17`, simpul `#E89A18` |
| Mata | putih `#FFFFFF`, pupil `#3D2415` |
| Mulut | `#5A2410`, lidah `#FF6B54` |
| Kilau | emas `#FFD05A`, koral `#FF9E8A` |

## Catatan teknis

- Tanpa `<linearGradient>`, tanpa `<filter>`, tanpa `opacity` — murni 100% path flat.
- Anggota belakang (tangan kanan + kaki) memakai satu warna lebih gelap untuk memberi kedalaman
  tanpa shading, seperti referensi.
- Badan memakai kurva Bézier tertutup, rotasi -3° agar fluid.
- Dua kilau empat-sisi sebagai aksen.

## Render ulang

```powershell
python tools/render.py maha.svg renders/final_flat_1024.png --size 1024 --bg "#ffffff"
python tools/compare.py --svg maha.svg --out renders/compare_flat_v2.png --refs refs/ref2.jpg refs/ref3.jpg
```
