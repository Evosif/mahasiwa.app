/**
 * Logo v9 (2026-12-18, pemilik: "logo kita ganti topi toga itu aja gak usah ada kepala maskot") = topi toga Maha saja:
 * papan navy, ikat kepala, tali & rumbai kuning, miring −8° — gaya & warna topi di `MahaFigure`
 * (src/components/MahaFlat.tsx), proporsinya dipertinggi (papan & ikat kepala lebih dalam) supaya terbaca di 16px. Warna ditulis hex karena file SVG publik & ikon PNG tidak bisa membaca variabel CSS.
 *
 * Satu sumber untuk semua: `scripts/build-logo.tsx` menulis public/logo-mark-*.svg, favicon.svg, logo-*.svg, dan
 * src/app/favicon.ico; src/lib/app-icon.tsx memakai `logoMarkSvg` untuk ikon aplikasi & gambar pratinjau tautan.
 * Versi gelap = papan lebih terang + tepi terang supaya topi tidak hilang di latar gelap.
 */
export const LOGO_VIEWBOX = "49 -12 110 110";

const AMBER = "#ffc23d";
const CAP = {
  light: { board: "#1f2336", band: "#2b3047", edge: "#1f2336" },
  dark: { board: "#34416a", band: "#2a3550", edge: "#8c9ac0" },
};

/**
 * Isi SVG logo (tanpa tag <svg>). `auto` = topi memakai kelas `.cap-board`/`.cap-band` yang diwarnai oleh <style>
 * berisi media query tema browser (khusus favicon.svg).
 */
export function logoMarkInner(mode: "light" | "dark" | "auto" = "light") {
  const cap = CAP[mode === "dark" ? "dark" : "light"];
  const board = mode === "auto" ? `class="cap-board"` : `fill="${cap.board}" stroke="${cap.edge}"`;
  const band = mode === "auto" ? `class="cap-band"` : `fill="${cap.band}"`;
  return [
    mode === "auto"
      ? `<style>.cap-board{fill:${CAP.light.board};stroke:${CAP.light.edge}}.cap-band{fill:${CAP.light.band}}@media (prefers-color-scheme:dark){.cap-board{fill:${CAP.dark.board};stroke:${CAP.dark.edge}}.cap-band{fill:${CAP.dark.band}}}</style>`
      : "",
    `<g transform="rotate(-8 104 44)">`,
    `<path ${band} d="M76 42h56v19c0 6.5-12.5 11-28 11s-28-4.5-28-11Z"/>`,
    `<path ${board} stroke-width="3" stroke-linejoin="round" d="M104 15 155 36 104 57 53 36Z"/>`,
    `<path fill="none" stroke="${AMBER}" stroke-width="4.4" stroke-linecap="round" d="M104 36 146 40v22"/>`,
    `<rect x="139.5" y="59" width="13" height="15" rx="4" fill="${AMBER}"/>`,
    `<circle cx="104" cy="36" r="5.6" fill="${AMBER}"/>`,
    `</g>`,
  ].join("");
}

/** SVG logo lengkap (dipakai ikon aplikasi lewat data URI & oleh skrip pembuat file publik). */
export function logoMarkSvg(mode: "light" | "dark" | "auto" = "light", size?: number) {
  const dim = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}"${dim}>${logoMarkInner(mode)}</svg>`;
}
