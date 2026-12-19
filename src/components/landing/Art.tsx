import { cn } from "@/lib/utils";

/* Lencana format materi `FormatBadge` (landing page & kartu materi di Dashboard). Warna palet lama (hex), sama di kedua
   tema. Adegan penutup lama (cekungan ala Duolingo) dicadangkan di backup/landing-v9-penutup/. */

const LINE = "#CBD5E1";

/** Baris "tulisan": batang membulat. */
function Bar({ x, y, w, h = 7, fill = LINE, opacity }: { x: number; y: number; w: number; h?: number; fill?: string; opacity?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} fillOpacity={opacity} />;
}

export type FormatKind = "pdf" | "word" | "ppt" | "foto" | "youtube" | "teks";

const letter = { textAnchor: "middle", fill: "#fff", fontWeight: 700, className: "font-display" } as const;
// Warna ubin tiap jenis: [muka, alas]. Lembar putih (pdf, teks) bertepi abu seperti lembar di ilustrasi.
const BADGE: Record<FormatKind, [string, string]> = {
  pdf: ["#fff", LINE],
  word: ["#3B82F6", "#1D4ED8"],
  ppt: ["#F97316", "#C2410C"],
  foto: ["#DBEAFE", "#93C5FD"],
  youtube: ["#EF4444", "#B91C1C"],
  teks: ["#fff", LINE],
};

/**
 * Lencana datar berwarna penuh, segaya dengan ilustrasi (ubin ber-alas "3D"), sama di tema terang & gelap.
 * Bentuk buatan sendiri (huruf, lembar, tombol putar), bukan logo resmi aplikasi mana pun. Menggantikan ikon garis
 * dalam kotak redup yang dinilai pemilik "aneh" (PDF dan Word hampir kembar, tenggelam di mode gelap).
 */
export function FormatBadge({ kind, className }: { kind: FormatKind; className?: string }) {
  const [face, edge] = BADGE[kind];
  const sheet = face === "#fff";
  return (
    <svg viewBox="0 0 32 34" fill="none" aria-hidden className={cn("shrink-0", className)}>
      <rect x={sheet ? 0.75 : 0} y="3" width={sheet ? 30.5 : 32} height="31" rx="8" fill={edge} />
      {sheet ? <rect x="0.75" y="0.75" width="30.5" height="29.5" rx="7.25" fill={face} stroke={edge} strokeWidth="1.5" /> : <rect width="32" height="31" rx="8" fill={face} />}
      {kind === "pdf" && (
        <>
          <rect x="4" y="9.5" width="24" height="12.5" rx="4" fill="#EF4444" />
          <text x="16" y="19" fontSize="8.6" {...letter}>
            PDF
          </text>
        </>
      )}
      {kind === "word" && (
        <text x="16" y="22" fontSize="18.5" {...letter}>
          W
        </text>
      )}
      {kind === "ppt" && (
        <text x="16.4" y="22" fontSize="18.5" {...letter}>
          P
        </text>
      )}
      {kind === "foto" && (
        <>
          <circle cx="22.4" cy="9.6" r="3.7" fill="#FACC15" />
          <path fill="#60A5FA" d="M0 23 10 13l7 7.5 4.5-4.5 10.1 9.5A8 8 0 0 1 24 31H8a8 8 0 0 1-8-8Z" />
        </>
      )}
      {kind === "youtube" && <path fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round" d="M13 10.2v10.6l9-5.3Z" />}
      {kind === "teks" && (
        <>
          <Bar x={7.5} y={8} w={17} h={3.2} fill="#94A3B8" />
          <Bar x={7.5} y={13.9} w={17} h={3.2} fill="#94A3B8" />
          <Bar x={7.5} y={19.8} w={10.5} h={3.2} fill="#94A3B8" />
        </>
      )}
    </svg>
  );
}
