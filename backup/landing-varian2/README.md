# Landing varian 2 "kartu & awan" (cadangan, 2026-12-19)

Varian dari landing v9: latar putih seperti aplikasi, kartu koleksi berwarna yang dimiringkan (ref kartu penghargaan
Chzzk), awan organik (`SoftCloud.tsx`: gembungan elips beda ukuran + alas 3D, tiap awan dimiringkan/diputar/dibalik
sendiri), Maha muncul dari balik awan (rig adegan `book`) dan mengintip dari balik kartu bento, kartu & awan masuk
dengan pegas + paralaks kursor (`useSpringStage.ts`). Dibuka lewat `/?varian=2`.

Kenapa tidak dipakai: pemilik memilih kembali ke v9 di `/` ("kita kembali ke yang awal aja").

Cara mengembalikan: salin file `.txt` ke tempat asalnya (tanpa `.txt`), terapkan `globals.css.diff.txt`
(token `--cloud`, `--cloud-deep`, `.trading-card`, `.spring-stage`). `page.tsx.txt` memilih v9 (`PosterSections`) atau
varian 2 (`CardsAndClouds`) dari `searchParams.varian`; `Art.tsx.txt` mengekspor `FORMATS` untuk keduanya.
