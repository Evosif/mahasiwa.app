/**
 * Ikon menu utama sidebar (2026-12-18): garis TEBAL satu warna (2.2; versi garis tipis ditolak: "terlalu kurus, gak
 * sesuai design kita"), sudut bulat, bentuknya senada dengan ikon flat di halaman (map bertab, lembar ujian bercentang,
 * piala, api). Menu aktif (`[aria-current="page"]`, CSS di globals.css) = ikon SOLID: bagian `.nav-tint` terisi penuh,
 * detail `.nav-cut` berganti warna latar baris sehingga tampak "terpotong".
 * Pemilik menolak ikon berwarna di sidebar ("over banget, overwhelming"); warna hanya untuk keadaan khusus
 * (api berwarna saat streak tinggi, lihat Sidebar.tsx).
 */
type IconProps = { className?: string; strokeWidth?: number };

function Svg({ className, strokeWidth = 2.2, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {children}
    </svg>
  );
}

/** Dashboard: empat petak, petak terakhir bulat. */
export function NavDashboard(props: IconProps) {
  return (
    <Svg {...props}>
      <rect className="nav-tint" x="3.5" y="3.5" width="7" height="7" rx="2.2" />
      <rect className="nav-tint" x="13.5" y="3.5" width="7" height="7" rx="2.2" />
      <rect className="nav-tint" x="3.5" y="13.5" width="7" height="7" rx="2.2" />
      <circle className="nav-tint" cx="17" cy="17" r="3.6" />
    </Svg>
  );
}

/** Mata Kuliah: map bertab. */
export function NavCourse(props: IconProps) {
  return (
    <Svg {...props}>
      <path className="nav-tint" d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.3a2 2 0 0 1 1.5.7L12.2 7.3H18a2.5 2.5 0 0 1 2.5 2.5v7.7A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5Z" />
      <path className="nav-cut" d="M3.5 10.8h17" />
    </Svg>
  );
}

/** Ujian: lembar ujian dengan centang. */
export function NavExam(props: IconProps) {
  return (
    <Svg {...props}>
      <rect className="nav-tint" x="5" y="3" width="14" height="18" rx="3" />
      <path className="nav-cut" d="m8.6 10 1.6 1.6 3.2-3.4M8.8 16h6.4" />
    </Svg>
  );
}

/** Leaderboard: piala. */
export function NavTrophy(props: IconProps) {
  return (
    <Svg {...props}>
      <path className="nav-tint" d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0Z" />
      <path d="M7.5 6.2H5.3a.8.8 0 0 0-.8.9c.3 2.3 1.5 3.7 3.5 4.1M16.5 6.2h2.2a.8.8 0 0 1 .8.9c-.3 2.3-1.5 3.7-3.5 4.1M12 14v3.5" />
      <path className="nav-tint" d="M8.5 20.5a3.5 3 0 0 1 7 0Z" />
    </Svg>
  );
}

/** Streak: api. */
export function NavFlame(props: IconProps) {
  return (
    <Svg {...props}>
      <path className="nav-tint" d="M12 2.8c.9 3.4 5.6 5.7 5.6 11.4A5.6 5.6 0 0 1 12 19.8a5.6 5.6 0 0 1-5.6-5.6c0-2.6 1.3-4.2 2.5-5.4.2 1.7.8 2.8 1.7 3.3-.1-3.4.4-6.4 1.4-9.3Z" />
    </Svg>
  );
}

/** Profil: kepala & bahu. */
export function NavUser(props: IconProps) {
  return (
    <Svg {...props}>
      <circle className="nav-tint" cx="12" cy="8.3" r="4" />
      <path className="nav-tint" d="M4.8 19.8c.5-3.4 3.4-5.8 7.2-5.8s6.7 2.4 7.2 5.8c.1.7-.4 1.2-1.1 1.2H5.9c-.7 0-1.2-.5-1.1-1.2Z" />
    </Svg>
  );
}
