# Uji kualitas catatan AI

Empat materi pendek dari jurusan berbeda untuk mengecek hasil AI **setiap kali prompt diubah**
(`NOTE_STYLE` di `src/lib/study.ts`, `src/lib/note-settings.ts`, `preferencesPrompt` di `src/lib/onboarding.ts`, `RULES` di `src/lib/ai.ts`).

| File | Bidang | Yang diuji |
|---|---|---|
| `sejarah-proklamasi.txt` | Sejarah | Kronologi & fakta (tanggal, tokoh) tidak boleh berubah; tanpa analogi dipaksakan |
| `ekonomi-elastisitas.txt` | Ekonomi | Rumus LaTeX, contoh hitungan, istilah dijelaskan |
| `kesehatan-hipertensi.txt` | Kesehatan | Angka medis tetap sesuai sumber, bahasa awam |
| `teknik-hukum-ohm.txt` | Teknik | Rumus & langkah hitung benar, satuan konsisten |

## Cara
1. Masuk ke aplikasi → **Materi Baru → Teks**, tempel isi satu file, pilih mata kuliah, mode **Standar** (ulangi dengan **Kilat** bila perlu).
2. Buka tiap bab, nilai 1–5 untuk setiap butir di bawah. Catat nilai rata-rata per materi.
3. Bandingkan dengan nilai sebelum prompt diubah. Perubahan prompt dianggap berhasil bila rata-rata naik dan tidak ada butir bernilai ≤ 2.

## Daftar periksa (1–5)
1. **Pembuka lugas**: langsung menyebut isi bab & kenapa penting; tanpa sapaan/nama/basa-basi.
2. **Istilah dijelaskan** saat pertama muncul, dengan kata sederhana.
3. **Subjudul jelas** menyebut isinya (bukan puitis/plesetan).
4. **Alur**: gagasan utama → kenapa/bagaimana → contoh nyata dari materi.
5. **Akurat**: tanggal, angka, tokoh, rumus sama dengan sumber; tidak ada fakta karangan.
6. **Analogi** hanya bila benar-benar memperjelas (untuk sejarah/fakta sebaiknya tidak ada).
7. **Poin = kalimat lengkap** (mode Kilat), bukan potongan kata.
8. **Rumus** ditulis LaTeX dan langkah hitungnya benar.
9. **Cek pemahaman** meminta menjelaskan/menerapkan, bukan menghafal.
10. **Mudah dipahami** oleh orang di luar jurusannya.
