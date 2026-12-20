import { cn } from "@/lib/utils";

/**
 * Ikon flat berwarna penuh (redesign Dashboard 2026-12-18, moodboard): bentuk sederhana dua nada, tanpa garis
 * tepi, warna dari token `--flat-*` (sama di kedua tema). Dipakai sebagai penanda angka & progres, bukan tombol;
 * ikon aksi/navigasi tetap ikon garis (sidebar berwarna ditolak; pengecualian: api saat streak tinggi).
 */
export type FlatIconName =
  | "flame"
  | "book"
  | "cards"
  | "trophy"
  | "bolt"
  | "target"
  | "shield"
  | "shield-empty"
  | "calendar"
  | "exam"
  | "doc"
  | "photo"
  | "video"
  | "text"
  | "upload"
  | "latihan"
  | "kuis"
  | "uas"
  | "cap"
  | "chat"
  | "pagi"
  | "siang"
  | "sore"
  | "malam"
  | "larut";

const PATHS: Record<FlatIconName, React.ReactNode> = {
  flame: (
    <>
      <path fill="var(--flat-orange)" d="M16 2.5c1.2 4.6 7.5 7.6 7.5 15.2A7.5 7.5 0 0 1 16 29.5a7.5 7.5 0 0 1-7.5-11.8c0-3.4 1.7-5.5 3.3-7.2.2 2.3 1 3.7 2.3 4.4C14 10 14.7 6 16 2.5Z" />
      <path fill="var(--flat-amber)" d="M16 15.5c.6 2.2 3.8 3.6 3.8 7.4a3.8 3.8 0 0 1-7.6 0c0-2.2 1.3-3.4 2.2-4.3.2 1 .5 1.6 1 2 .1-1.8.2-3.4.6-5.1Z" />
    </>
  ),
  book: (
    <>
      <path fill="var(--flat-blue-deep)" d="M6 7.5A3.5 3.5 0 0 1 9.5 4H26v21H9.5A3.5 3.5 0 0 0 6 28.5Z" />
      <path fill="var(--flat-blue)" d="M6 7.5A3.5 3.5 0 0 1 9.5 4H24v19H9.5A3.5 3.5 0 0 0 6 26.5Z" />
      <path fill="#fff" d="M9.5 25H26v3.5H9.5a1.75 1.75 0 0 1 0-3.5Z" />
      <rect x="11" y="9" width="9" height="2.6" rx="1.3" fill="#fff" fillOpacity=".85" />
    </>
  ),
  cards: (
    <>
      <rect x="9" y="3.5" width="17" height="21" rx="3.5" fill="var(--flat-green-deep)" transform="rotate(9 17.5 14)" />
      <rect x="6" y="7" width="17" height="21" rx="3.5" fill="var(--flat-green)" />
      <rect x="9.5" y="12" width="10" height="2.6" rx="1.3" fill="#fff" />
      <rect x="9.5" y="17" width="7" height="2.6" rx="1.3" fill="#fff" fillOpacity=".75" />
    </>
  ),
  trophy: (
    <>
      <path fill="var(--flat-amber-deep)" d="M7 7h3v2H8.5c0 2.7 1.2 4.4 2.7 5.2l-.9 1.9C7.6 14.8 6 12.3 6 8a1 1 0 0 1 1-1Zm18 0h-3v2h1.5c0 2.7-1.2 4.4-2.7 5.2l.9 1.9c2.7-1.3 4.3-3.8 4.3-8.1a1 1 0 0 0-1-1Z" />
      <path fill="var(--flat-amber)" d="M9.5 4h13v8a6.5 6.5 0 0 1-13 0Z" />
      <rect x="14.25" y="17.5" width="3.5" height="5" fill="var(--flat-amber-deep)" />
      <rect x="9.5" y="22.5" width="13" height="5" rx="2" fill="var(--flat-amber-deep)" />
      <path fill="#fff" fillOpacity=".55" d="M12.5 6.5h2.2v6.2c0 .9-1 1.3-1.6.7a3.8 3.8 0 0 1-.6-2.1Z" />
    </>
  ),
  bolt: (
    <>
      <path fill="var(--flat-orange)" d="M18.5 2.5 6.5 18h8l-2 11.5L25.5 13h-8.2Z" />
      <path fill="var(--flat-amber)" d="m17.5 7-6.2 8.6h5.4L15.8 22l5.3-7h-4.8Z" />
    </>
  ),
  target: (
    <>
      <circle cx="16" cy="16" r="13" fill="var(--flat-red)" />
      <circle cx="16" cy="16" r="9" fill="#fff" />
      <circle cx="16" cy="16" r="5" fill="var(--flat-red)" />
      <circle cx="16" cy="16" r="1.8" fill="#fff" />
    </>
  ),
  shield: (
    <>
      <path fill="var(--flat-blue-deep)" d="M16 3 27 7v8c0 7-4.8 11.4-11 14C9.8 26.4 5 22 5 15V7Z" />
      <path fill="var(--flat-blue)" d="M16 3v26C9.8 26.4 5 22 5 15V7Z" />
    </>
  ),
  "shield-empty": <path fill="var(--raised)" stroke="var(--line)" strokeWidth="1.5" d="M16 3.8 26.2 7.5V15c0 6.5-4.4 10.6-10.2 13.1C10.2 25.6 5.8 21.5 5.8 15V7.5Z" />,
  calendar: (
    <>
      <rect x="4" y="6" width="24" height="22" rx="4" fill="#fff" stroke="var(--line)" strokeWidth="1.5" />
      <path fill="var(--flat-red)" d="M8 6h16a4 4 0 0 1 4 4v3H4v-3a4 4 0 0 1 4-4Z" />
      <rect x="9" y="3" width="3" height="6" rx="1.5" fill="var(--flat-red-deep)" />
      <rect x="20" y="3" width="3" height="6" rx="1.5" fill="var(--flat-red-deep)" />
      <rect x="9" y="17" width="5" height="5" rx="1.5" fill="var(--flat-red)" />
    </>
  ),
  // lembar ujian bernilai: kertas putih, nilai bulat merah, baris jawaban bercentang hijau
  exam: (
    <>
      <rect x="5.5" y="3.5" width="21" height="25" rx="3.5" fill="#fff" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="20.5" cy="9.5" r="3.8" fill="var(--flat-red)" />
      <path d="m9.3 15.4 1.7 1.7 3-3.4M9.3 22.4l1.7 1.7 3-3.4" fill="none" stroke="var(--flat-green)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="16" y="14.6" width="6.5" height="2.4" rx="1.2" fill="var(--line)" />
      <rect x="16" y="21.6" width="5" height="2.4" rx="1.2" fill="var(--line)" />
    </>
  ),
  // dokumen: halaman biru bersudut terlipat + baris teks putih (kotak optik ±20×24, sama dengan ikon kartu lain)
  doc: (
    <>
      <rect x="6" y="4" width="20" height="24" rx="4.2" fill="var(--flat-blue)" />
      <path fill="var(--flat-blue-deep)" d="M19 4l7 7h-4.8A2.2 2.2 0 0 1 19 8.8Z" />
      <rect x="9.8" y="14.2" width="11.6" height="2.5" rx="1.25" fill="#fff" />
      <rect x="9.8" y="19.3" width="8.2" height="2.5" rx="1.25" fill="#fff" fillOpacity=".8" />
    </>
  ),
  // foto: dua kartu bertumpuk hijau + gunung & matahari putih (kotak optik ±24×22)
  photo: (
    <>
      <rect x="7" y="4" width="21" height="18" rx="4.2" fill="var(--flat-green-deep)" />
      <rect x="4" y="7.5" width="22.5" height="18.5" rx="4.2" fill="var(--flat-green)" />
      <circle cx="10.4" cy="12.8" r="2.2" fill="#fff" />
      <path fill="#fff" d="M6.6 22.6l5.3-6.1a1.4 1.4 0 0 1 2.1 0l2.4 3 1.2-1.5a1.4 1.4 0 0 1 2.1 0l3.6 4.3a1 1 0 0 1-.8 1.6H7.4a1 1 0 0 1-.8-1.3Z" />
    </>
  ),
  // video: layar merah bertumpuk + segitiga putar putih kecil di tengah (kotak optik ±24×20)
  video: (
    <>
      <rect x="4" y="8" width="24" height="17" rx="5.2" fill="var(--flat-red-deep)" />
      <rect x="4" y="5.5" width="24" height="17" rx="5.2" fill="var(--flat-red)" />
      <path fill="#fff" d="M13.5 10.35a1.2 1.2 0 0 1 1.8-1.02l5.1 3.07a1.2 1.2 0 0 1 0 2.04l-5.1 3.07a1.2 1.2 0 0 1-1.8-1.02Z" />
    </>
  ),
  // teks: kartu catatan kuning bertumpuk + baris tulisan putih (kotak optik ±23×23)
  text: (
    <>
      <rect x="6" y="5.5" width="21.5" height="21.5" rx="5.2" fill="var(--flat-amber-deep)" />
      <rect x="4.5" y="4.5" width="21.5" height="21.5" rx="5.2" fill="var(--flat-amber)" />
      <rect x="8.6" y="9.5" width="13" height="2.5" rx="1.25" fill="#fff" />
      <rect x="8.6" y="14.4" width="9" height="2.5" rx="1.25" fill="#fff" fillOpacity=".8" />
      <rect x="8.6" y="19.3" width="5.8" height="2.5" rx="1.25" fill="#fff" fillOpacity=".65" />
    </>
  ),
  // unggah: lingkaran biru + panah naik putih
  upload: (
    <>
      <circle cx="16" cy="16" r="13" fill="var(--flat-blue)" />
      <rect x="13.8" y="11" width="4.4" height="10.5" rx="2.2" fill="#fff" />
      <path d="M9.6 16 16 9.6 22.4 16" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // ikon khusus pilihan Jenis ujian (bukan dipakai di halaman lain):
  // latihan: barbel oranye
  // Topi toga (kartu "Tentang kamu" di Profil): biru flat supaya tetap terbaca di kartu gelap (navy topi Maha hilang)
  cap: (
    <>
      <path fill="var(--flat-blue-deep)" d="M8.2 15.2h15.6v5.6c0 2.2-3.5 3.9-7.8 3.9s-7.8-1.7-7.8-3.9Z" />
      <path fill="var(--flat-blue)" d="M16 6.5 29.5 12.6 16 18.7 2.5 12.6Z" />
      <path fill="none" stroke="var(--flat-amber)" strokeWidth="1.8" strokeLinecap="round" d="M16 12.6 25.6 14.2v6.6" />
      <rect x="24" y="20" width="3.2" height="4.6" rx="1.2" fill="var(--flat-amber)" />
      <circle cx="16" cy="12.6" r="1.7" fill="var(--flat-amber)" />
    </>
  ),
  // Gelembung obrolan (kartu "Cara AI menjelaskan" di Profil)
  chat: (
    <>
      <path fill="var(--flat-green-deep)" d="M9 24.5 7.6 29.2c-.2.7.6 1.2 1.2.8l5.6-4Z" />
      <rect x="3.5" y="5" width="25" height="20" rx="7" fill="var(--flat-green)" />
      <circle cx="10.6" cy="15" r="2" fill="#fff" />
      <circle cx="16" cy="15" r="2" fill="#fff" fillOpacity=".85" />
      <circle cx="21.4" cy="15" r="2" fill="#fff" fillOpacity=".7" />
    </>
  ),
  // Waktu belajar (Kenalan): matahari terbit, matahari siang, matahari terbenam, bulan sabit, bulan + bintang di langit malam
  pagi: (
    <>
      <path d="M16 5.5v3.2M7.6 9.6l2.2 2.2M24.4 9.6l-2.2 2.2" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="2.6" strokeLinecap="round" />
      <path fill="var(--flat-amber)" d="M7.5 21.5a8.5 8.5 0 0 1 17 0Z" />
      <rect x="3.5" y="21.5" width="25" height="3.6" rx="1.8" fill="var(--flat-blue)" />
    </>
  ),
  siang: (
    <>
      <path
        d="M16 3v3.4M16 25.6V29M3 16h3.4M25.6 16H29M6.8 6.8l2.4 2.4M22.8 22.8l2.4 2.4M6.8 25.2l2.4-2.4M22.8 9.2l2.4-2.4"
        fill="none"
        stroke="var(--flat-amber-deep)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="7.2" fill="var(--flat-amber)" />
    </>
  ),
  sore: (
    <>
      <path fill="var(--flat-orange)" d="M5.5 20a10.5 10.5 0 0 1 21 0Z" />
      <rect x="3" y="20" width="26" height="3.6" rx="1.8" fill="var(--flat-orange-deep)" />
      <rect x="8.5" y="25.6" width="15" height="2.8" rx="1.4" fill="var(--flat-orange-deep)" fillOpacity=".55" />
    </>
  ),
  malam: (
    <>
      <path fill="var(--flat-amber)" d="M19.5 4.2a12 12 0 1 0 8.6 17.9A10 10 0 0 1 19.5 4.2Z" />
      <circle cx="25.5" cy="8" r="1.7" fill="var(--flat-amber-deep)" />
    </>
  ),
  larut: (
    <>
      <circle cx="16" cy="16" r="13.5" fill="var(--maha-cap)" />
      <path fill="var(--flat-cream)" d="M17.6 8.2a8 8 0 1 0 6.3 12.2 6.6 6.6 0 0 1-6.3-12.2Z" />
      <path fill="var(--flat-amber)" d="M23 7.2c.3 1.4 1.1 2.2 2.5 2.5-1.4.3-2.2 1.1-2.5 2.5-.3-1.4-1.1-2.2-2.5-2.5 1.4-.3 2.2-1.1 2.5-2.5Z" />
      <circle cx="9.5" cy="10.5" r="1.1" fill="var(--flat-cream)" />
    </>
  ),
  latihan: (
    <>
      <rect x="9.5" y="14.2" width="13" height="3.6" rx="1.8" fill="var(--flat-orange-deep)" />
      <rect x="6" y="8.4" width="5.6" height="15.2" rx="2.8" fill="var(--flat-orange)" />
      <rect x="20.4" y="8.4" width="5.6" height="15.2" rx="2.8" fill="var(--flat-orange)" />
      <rect x="2.4" y="11" width="3.6" height="10" rx="1.8" fill="var(--flat-orange-deep)" />
      <rect x="26" y="11" width="3.6" height="10" rx="1.8" fill="var(--flat-orange-deep)" />
    </>
  ),
  // kuis: gelembung kuning berisi tanda tanya putih
  kuis: (
    <>
      <path fill="var(--flat-amber-deep)" d="M9.5 21h6l-4.8 5.2a.8.8 0 0 1-1.2-.8Z" />
      <rect x="4" y="4.5" width="24" height="17.5" rx="6" fill="var(--flat-amber)" />
      <path d="M13.1 11a2.95 2.95 0 0 1 5.8.5c0 1.2-.8 1.9-1.7 2.5-.7.5-1.05.9-1.05 1.7" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="16.15" cy="18.1" r="1.65" fill="#fff" />
    </>
  ),
  // uas: bendera garis akhir hijau bertanda centang putih
  uas: (
    <>
      <rect x="9" y="5" width="3" height="22" rx="1.5" fill="var(--flat-green-deep)" />
      <rect x="6.5" y="25" width="8" height="3" rx="1.5" fill="var(--flat-green-deep)" />
      <path fill="var(--flat-green)" d="M12 6.5h14.2a1.7 1.7 0 0 1 1.3 2.8L25.6 12l1.9 2.7a1.7 1.7 0 0 1-1.3 2.8H12Z" />
      <path d="m15.6 12.2 2.1 2.1 3.6-4" fill="none" stroke="#fff" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

/** `className` wajib memuat ukuran (`size-*`) bila diisi; tanpa className = 32px. */
/** Isi ikon flat (kotak 32×32) tanpa `<svg>`, untuk ditempel di dalam ilustrasi SVG lain (landing page). */
export function FlatGlyph({ name }: { name: FlatIconName }) {
  return <>{PATHS[name]}</>;
}

export function FlatIcon({ name, className }: { name: FlatIconName; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("shrink-0", className ?? "size-8")}>
      {PATHS[name]}
    </svg>
  );
}

/** Warna flat untuk benda milik pengguna (mis. map mata kuliah): ditetapkan dari id, jadi warnanya tetap sama. */
export type FlatTone = "blue" | "green" | "amber" | "red" | "orange";
const TONES: FlatTone[] = ["blue", "green", "amber", "red", "orange"];
export function toneFor(id: string): FlatTone {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

/** Map flat berisi kertas (Mata Kuliah), warnanya mengikuti mata kuliahnya. */
export function FlatFolder({ tone, className }: { tone: FlatTone; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("shrink-0", className ?? "size-8")}>
      <path fill={`var(--flat-${tone}-deep)`} d="M3.5 8.5a3 3 0 0 1 3-3h6.3a3 3 0 0 1 2.3 1.1L16.6 8.5h9a3 3 0 0 1 3 3V25a3 3 0 0 1-3 3h-19a3 3 0 0 1-3-3Z" />
      <rect x="7" y="9.5" width="18" height="12" rx="1.8" fill="#fff" />
      <rect x="10" y="12.4" width="8" height="2" rx="1" fill="var(--maha-paper-line)" />
      <path fill={`var(--flat-${tone})`} d="M3.5 15a3 3 0 0 1 3-3h19.2a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6.5a3 3 0 0 1-3-3Z" />
    </svg>
  );
}
