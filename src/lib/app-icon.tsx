import { ImageResponse } from "next/og";
import { logoMarkSvg } from "./logo-mark";

/**
 * Ikon aplikasi PNG (layar utama HP / PWA) dari logo v9 = topi toga Maha (src/lib/logo-mark.ts, sama dengan
 * public/logo-mark-light.svg), di atas latar oranye sangat muda dengan ruang aman supaya tetap utuh saat dipotong
 * bulat (maskable). Logo sebelumnya: backup/logo-v6/, backup/logo-v5/, backup/logo-v4/ (badan penuh), backup/logo-v3/.
 */
export function appIcon(size: number) {
  const mark = Math.round(size * 0.66);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#FFF1E6" }}>
        {mascotMark(mark)}
      </div>
    ),
    { width: size, height: size },
  );
}

/** Logo (topi toga) sebagai gambar untuk ImageResponse (ikon aplikasi & gambar pratinjau tautan). */
export function mascotMark(size: number) {
  const src = `data:image/svg+xml;base64,${btoa(logoMarkSvg("light", size))}`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} width={size} height={size} alt="" />;
}
