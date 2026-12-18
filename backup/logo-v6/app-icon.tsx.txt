import { ImageResponse } from "next/og";

const HEAD = "M24 16c10.8 0 19 7.6 19 17.2 0 7.4-6 11.8-13.2 11.8H18.2C11 45 5 40.6 5 33.2 5 23.6 13.2 16 24 16Z";

/**
 * Ikon aplikasi PNG (layar utama HP / PWA) dari kepala maskot bertopi toga v6 (sama dengan
 * public/logo-mark-light.svg), di atas latar oranye sangat muda dengan ruang aman supaya tetap utuh saat
 * dipotong bulat (maskable). Logo sebelumnya: backup/logo-v5/, backup/logo-v4/ (badan penuh), backup/logo-v3/.
 */
export function appIcon(size: number) {
  const mark = Math.round(size * 0.62);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFF1E6" }}>
        {mascotMark(mark)}
      </div>
    ),
    { width: size, height: size },
  );
}

/** Kepala maskot bertopi toga v6 sebagai SVG untuk ImageResponse (ikon aplikasi & gambar pratinjau tautan). */
export function mascotMark(size: number) {
  return (
    <svg width={size} height={size} viewBox="4 5.75 40 40" fill="none">
      <defs>
        <clipPath id="h">
          <path d={HEAD} />
        </clipPath>
      </defs>
      <path fill="#FB923C" d={HEAD} />
      <ellipse clipPath="url(#h)" cx="24" cy="50" rx="24" ry="9.2" fill="#F97316" />
      <ellipse cx="12.5" cy="24.5" rx="3.2" ry="1.7" fill="rgba(255,255,255,0.35)" transform="rotate(-35 12.5 24.5)" />
      <ellipse cx="11.2" cy="35.2" rx="3.2" ry="1.8" fill="rgba(244,63,94,0.35)" />
      <ellipse cx="36.8" cy="35.2" rx="3.2" ry="1.8" fill="rgba(244,63,94,0.35)" />
      <ellipse cx="18" cy="30" rx="2.9" ry="3.6" fill="#1C263A" />
      <ellipse cx="30" cy="30" rx="2.9" ry="3.6" fill="#1C263A" />
      <circle cx="18" cy="28.9" r="1.15" fill="#fff" />
      <circle cx="30" cy="28.9" r="1.15" fill="#fff" />
      <path fill="#7C2D12" stroke="#7C2D12" strokeWidth="0.6" strokeLinejoin="round" d="M21 34h6c0 2.1-1.35 3.5-3 3.5S21 36.1 21 34Z" />
      <path fill="#FB7185" d="M22.4 36.8c1-.75 2.2-.75 3.2 0-.45.45-1 .7-1.6.7s-1.15-.25-1.6-.7Z" />
      <g transform="rotate(-8 24 14)">
        <path fill="#2A3550" d="M15 12.5v5c0 2 4 3.5 9 3.5s9-1.5 9-3.5v-5Z" />
        <path fill="#1E2638" stroke="#3A4666" strokeWidth="0.9" strokeLinejoin="round" d="M24 6.5 39 11.5 24 16.5 9 11.5Z" />
        <path stroke="#FACC15" strokeWidth="1.3" strokeLinecap="round" d="M24 11.5 36 12.5v5.2" />
        <circle cx="24" cy="11.5" r="1.5" fill="#FACC15" />
        <path fill="#FACC15" d="M34.6 17.2h2.8l.8 4.3h-4.4Z" />
      </g>
    </svg>
  );
}
