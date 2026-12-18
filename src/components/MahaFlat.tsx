/**
 * Maskot Maha v7 (redesign 2026-12-18, moodboard maskot flat & imut): badan kotak membulat oranye, mata gelap
 * berkilau, moncong & perut krem, pipi merona, senyum kecil berlidah, tangan & kaki pendek bulat (satu melambai),
 * topi toga kecil. Dua nada flat: anggota badan di belakang lebih gelap. Tanpa garis tepi.
 * Versi v7 pertama (kubah tanpa tangan, mata melotot, mulut bergigi) ditolak pemilik: "creepy, gak imut".
 *
 * Warna dari token `--maha-*` / `--flat-amber` (globals.css), sama di kedua tema. Kedip lewat opacity kelopak
 * (bukan scaleY, lihat AGENTS.md §11), mati saat animasi dikurangi.
 */
export function MahaFlat({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 200 220"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect x="112" y="170" width="28" height="34" rx="13" fill="var(--maha-shade)" />
      <rect x="66" y="170" width="28" height="34" rx="13" fill="var(--maha-body)" />
      <path d="M158 122 172 150" stroke="var(--maha-shade)" strokeWidth="24" strokeLinecap="round" />
      <rect x="38" y="48" width="128" height="134" rx="54" fill="var(--maha-body)" />
      <ellipse cx="102" cy="160" rx="29" ry="18" fill="var(--maha-cream)" />
      <path className="maha-wave" d="M50 120 26 86" stroke="var(--maha-body)" strokeWidth="24" strokeLinecap="round" />
      <ellipse cx="62" cy="118" rx="9" ry="6" fill="var(--maha-blush)" fillOpacity=".45" />
      <ellipse cx="142" cy="118" rx="9" ry="6" fill="var(--maha-blush)" fillOpacity=".45" />
      <ellipse cx="80" cy="100" rx="11" ry="13" fill="var(--maha-ink)" />
      <ellipse cx="124" cy="100" rx="11" ry="13" fill="var(--maha-ink)" />
      <circle cx="84" cy="95" r="4.2" fill="#fff" />
      <circle cx="128" cy="95" r="4.2" fill="#fff" />
      <circle cx="77" cy="105" r="1.8" fill="#fff" />
      <circle cx="121" cy="105" r="1.8" fill="#fff" />
      {/* kelopak: menutup mata sekejap (kedip) */}
      <g className="maha-lids">
        <ellipse cx="80" cy="100" rx="12.5" ry="14.5" fill="var(--maha-body)" />
        <ellipse cx="124" cy="100" rx="12.5" ry="14.5" fill="var(--maha-body)" />
        <path d="M70 102q10 6 20 0M114 102q10 6 20 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3" strokeLinecap="round" />
      </g>
      <ellipse cx="102" cy="122" rx="19" ry="13" fill="var(--maha-cream)" />
      <path d="M96 114.5c0-2 2.6-3 6-3s6 1 6 3c0 2.4-3.4 4.8-6 4.8s-6-2.4-6-4.8Z" fill="var(--maha-ink)" />
      <path d="M94 124c2.2 3.4 5 5 8 5s5.8-1.6 8-5" fill="none" stroke="var(--maha-ink)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M98.5 127.6c1 2.6 2.2 3.8 3.5 3.8s2.5-1.2 3.5-3.8c-2.3.9-4.7.9-7 0Z" fill="var(--maha-blush)" />
      <g transform="rotate(-8 104 40)">
        <path fill="var(--maha-cap-band)" d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z" />
        <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
        <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M104 36 140 40v16" />
        <rect x="135" y="54" width="10" height="11" rx="3" fill="var(--flat-amber)" />
        <circle cx="104" cy="36" r="4.2" fill="var(--flat-amber)" />
      </g>
    </svg>
  );
}
