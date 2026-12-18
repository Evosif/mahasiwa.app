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
  | "upload";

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
  // dokumen: halaman biru bersudut terlipat + baris teks putih
  doc: (
    <>
      <rect x="5" y="3" width="22" height="26" rx="4.5" fill="var(--flat-blue)" />
      <path fill="var(--flat-blue-deep)" d="M19 3l8 8h-5.5A2.5 2.5 0 0 1 19 8.5Z" />
      <rect x="9.5" y="14" width="13" height="2.7" rx="1.35" fill="#fff" />
      <rect x="9.5" y="19.6" width="9" height="2.7" rx="1.35" fill="#fff" fillOpacity=".8" />
    </>
  ),
  // foto: dua kartu bertumpuk hijau + gunung & matahari putih
  photo: (
    <>
      <rect x="6.5" y="3" width="22" height="19" rx="4.5" fill="var(--flat-green-deep)" />
      <rect x="3" y="6.5" width="23.5" height="20" rx="4.5" fill="var(--flat-green)" />
      <circle cx="9.8" cy="12.2" r="2.4" fill="#fff" />
      <path fill="#fff" d="M5.7 23.3l5.4-6.4a1.5 1.5 0 0 1 2.3 0l2.5 3.1 1.3-1.6a1.5 1.5 0 0 1 2.3 0l3.7 4.5a1.05 1.05 0 0 1-.8 1.7H6.5a1.05 1.05 0 0 1-.8-1.3Z" />
    </>
  ),
  // video: layar merah bertumpuk + segitiga putar putih (kecil & di tengah layar)
  video: (
    <>
      <rect x="3.5" y="7" width="25" height="18" rx="5.5" fill="var(--flat-red-deep)" />
      <rect x="3.5" y="5" width="25" height="18" rx="5.5" fill="var(--flat-red)" />
      <path fill="#fff" d="M12.9 10.15a1.35 1.35 0 0 1 2-1.15l6.4 3.85a1.35 1.35 0 0 1 0 2.3l-6.4 3.85a1.35 1.35 0 0 1-2-1.15Z" />
    </>
  ),
  // teks: kartu catatan kuning bertumpuk + baris tulisan putih
  text: (
    <>
      <rect x="5.5" y="5.5" width="22" height="22" rx="5.5" fill="var(--flat-amber-deep)" />
      <rect x="4" y="4" width="22.5" height="22.5" rx="5.5" fill="var(--flat-amber)" />
      <rect x="8.5" y="9.4" width="13.5" height="2.7" rx="1.35" fill="#fff" />
      <rect x="8.5" y="14.5" width="9.5" height="2.7" rx="1.35" fill="#fff" fillOpacity=".8" />
      <rect x="8.5" y="19.6" width="6" height="2.7" rx="1.35" fill="#fff" fillOpacity=".65" />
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
};

/** `className` wajib memuat ukuran (`size-*`) bila diisi; tanpa className = 32px. */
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
