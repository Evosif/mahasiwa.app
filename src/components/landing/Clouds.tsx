import { cn } from "@/lib/utils";

/**
 * Tepi awan bergerigi berlapis (pola peralihan di referensi pemilik: langit Duolingo yang turun ke blok warna solid,
 * halaman recap yang disambung awan). Flat: tiap lapis satu warna, tanpa gradasi/glow. Satu adegan berskala tetap
 * (kanvas 3000 × 160, `xMidYMax slice`, skala lewat `--s`), jadi lengkung awan tidak melar di layar lebar; sisi kiri &
 * kanan yang tidak muat terpotong.
 *
 * `layers` = warna lapis dari BELAKANG (paling atas) ke DEPAN (paling bawah, menyatu dengan blok di bawahnya).
 * `bg` = warna di atas awan (latar halaman / blok di atasnya).
 */

/** Jari-jari tonjolan awan, diulang sepanjang kanvas (variasi supaya tidak terlihat seperti pola mesin). */
const BUMPS = [74, 52, 88, 60, 80, 48, 94, 58, 70, 54, 86, 62];

/** Path area di BAWAH garis awan: tonjolan setengah lingkaran berjejer dari x −1500 sampai 1500 di ketinggian `base`. */
function cloudPath(base: number, phase: number, scale = 1) {
  let x = -1500 - phase;
  let i = 0;
  let d = `M${x} 160V${base}`;
  while (x < 1500) {
    const r = BUMPS[i % BUMPS.length] * scale;
    const nx = x + r * 1.8;
    // busur ke atas (sweep 1): puncak tonjolan ± r·0,9 di atas garis dasar
    d += `A${r} ${r} 0 0 1 ${nx.toFixed(1)} ${base}`;
    x = nx;
    i++;
  }
  return `${d}V160Z`;
}

export function CloudEdge({ layers, bg, className }: { layers: string[]; bg: string; className?: string }) {
  // lapis belakang paling tinggi; tiap lapis berikutnya 30 unit lebih rendah & bergeser supaya tonjolannya tidak sejajar
  return (
    <div aria-hidden className={cn("relative select-none [--s:0.55] sm:[--s:0.75] lg:[--s:0.9]", className)}>
      <svg
        viewBox="-1500 0 3000 160"
        preserveAspectRatio="xMidYMax slice"
        className="block h-[calc(160px*var(--s))] w-full"
      >
        <rect x="-1500" y="0" width="3000" height="160" fill={bg} />
        {layers.map((c, i) => (
          <path key={i} d={cloudPath(72 + i * 30, i * 61, 1 - i * 0.06)} fill={c} />
        ))}
      </svg>
    </div>
  );
}
