/**
 * Ikon menu "Catatan" yang meniru bentuk ikon di pelajarin.ai (garis tipis, sudut bulat).
 * Menerima props yang sama dengan ikon lucide yang dipakai sidebar (className, strokeWidth).
 */
type IconProps = { className?: string; strokeWidth?: number };

function Svg({ className, strokeWidth = 1.6, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {children}
    </svg>
  );
}

/** Bab: buku terbuka (dua halaman). */
export function BabIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 6.5a2 2 0 0 1 2-2H10a2 2 0 0 1 2 2 2 2 0 0 1 2-2h4.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14a2 2 0 0 0-2 1 2 2 0 0 0-2-1H5.5a2 2 0 0 1-2-2Z" />
      <path d="M12 6.5v14" />
    </Svg>
  );
}

/** Flashcards: kartu di atas tumpukan kartu. */
export function FlashcardsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="3" width="14" height="10" rx="2.5" />
      <path d="M9.5 8h5" />
      <path d="M4.5 16.5h15" />
      <path d="M6.5 20h11" />
    </Svg>
  );
}

/** Kuis: gelembung percakapan bulat berisi garis. */
export function KuisIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 20.5 4.8 16.6A8.5 8 0 1 1 8.2 19.5Z" />
      <path d="M8.5 10.5h7" />
      <path d="M8.5 14h4.5" />
    </Svg>
  );
}

/** Chat: dua bintang kilau. */
export function ChatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 3.5c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6Z" />
      <path d="M17.5 14.5c.3 1.7 1.1 2.6 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.2 2.5-1.1 2.8-2.8Z" />
    </Svg>
  );
}

/** Mind Map: simpul induk bercabang ke dua simpul anak. */
export function MindMapIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="7" height="5.5" rx="1.8" />
      <rect x="13.5" y="9.5" width="7.5" height="5" rx="1.8" />
      <rect x="13.5" y="16.5" width="7.5" height="5" rx="1.8" />
      <path d="M6.5 8.5V16a3 3 0 0 0 3 3h4" />
      <path d="M6.5 12h7" />
    </Svg>
  );
}

/** Dokumen: kertas dengan sudut terlipat. */
export function DokumenIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19" />
    </Svg>
  );
}

/** Bab yang sedang dibuka (sidebar): kertas terisi. */
export function ChapterFileIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M13.2 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10a2.5 2.5 0 0 0 2.5-2.5V8.8h-3.8a2.5 2.5 0 0 1-2.5-2.5Z" fill="currentColor" />
      <path d="M14.8 2.9v3.4c0 .5.4.9.9.9h3.4Z" fill="currentColor" />
    </svg>
  );
}

/** Ekspor PDF: panah naik ke garis. */
export function ExportIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 4h14" />
      <path d="M12 20V8.5" />
      <path d="m7.5 13 4.5-4.5 4.5 4.5" />
    </Svg>
  );
}

/** Folder terbuka (terisi), untuk mata kuliah seperti di pelajarin.ai. */
export function FolderIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h4.38a1.5 1.5 0 0 1 1.06.44L11.5 6h6A1.5 1.5 0 0 1 19 7.5V9H7.7a2 2 0 0 0-1.85 1.24L3 17.2Z" />
      <path d="M6.78 11.1a1.5 1.5 0 0 1 1.38-.9h13.1a.9.9 0 0 1 .83 1.25l-2.8 6.73a1.5 1.5 0 0 1-1.39.92H3.9a.9.9 0 0 1-.83-1.25Z" />
    </svg>
  );
}

/** Berkas (terisi) dengan sudut terlipat, untuk daftar file unggahan. */
export function FileFilledIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M6.5 2H13v5a2 2 0 0 0 2 2h5v10.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      <path d="M14.5 2.4 19.6 7.5H15a.5.5 0 0 1-.5-.5Z" />
    </svg>
  );
}

/** Video YouTube: layar lebar bersudut bulat + tombol putar (garis, seperti ikon lucide). */
export function YouTubeIcon(props: IconProps) {
  return (
    <Svg strokeWidth={2} {...props}>
      <path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3Z" />
    </Svg>
  );
}
