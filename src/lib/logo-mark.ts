/**
 * Logo v8 (2026-12-18, pemilik: "logonya juga ganti, sesuaikan sama maskot baru") = kepala Maha v7: badan kotak
 * membulat yang dipendekkan jadi kepala, telinga beruang, mata putih besar berpupil lonjong + kilau "gigitan", senyum
 * garis, topi toga navy berumbai kuning. Geometri sama dengan `MahaFigure` (src/components/MahaFlat.tsx), warna = token
 * `--maha-*` (ditulis hex karena file SVG publik & ikon PNG tidak bisa membaca variabel CSS).
 *
 * Satu sumber untuk semua: `scripts/build-logo.tsx` menulis public/logo-mark-*.svg, favicon.svg, logo-*.svg, dan
 * src/app/favicon.ico; src/lib/app-icon.tsx memakai `logoMarkSvg` untuk ikon aplikasi & gambar pratinjau tautan.
 * Versi gelap = topi lebih terang + tepi terang supaya topi tidak hilang di latar gelap (sama seperti logo v6).
 */
export const LOGO_VIEWBOX = "34 15 136 136";

const C = { body: "#ff8a3d", shade: "#f2711c", cream: "#ffe3c4", ink: "#3a2418", amber: "#ffc23d" };
const CAP = {
  light: { board: "#1f2336", band: "#2b3047", edge: "#1f2336" },
  dark: { board: "#34416a", band: "#2a3550", edge: "#8c9ac0" },
};

function softRect(x: number, y: number, w: number, h: number, [tl, tr, br, bl]: [number, number, number, number]) {
  return `M${x + tl} ${y}H${x + w - tr}Q${x + w} ${y} ${x + w} ${y + tr}V${y + h - br}Q${x + w} ${y + h} ${x + w - br} ${y + h}H${x + bl}Q${x} ${y + h} ${x} ${y + h - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`;
}
const HEAD = softRect(38, 49, 128, 97, [48, 54, 40, 42]);

/**
 * Isi SVG logo (tanpa tag <svg>). `auto` = topi memakai kelas `.cap-board`/`.cap-band` yang diwarnai oleh <style>
 * berisi media query tema browser (khusus favicon.svg).
 */
export function logoMarkInner(mode: "light" | "dark" | "auto" = "light") {
  const cap = CAP[mode === "dark" ? "dark" : "light"];
  const board = mode === "auto" ? `class="cap-board"` : `fill="${cap.board}" stroke="${cap.edge}"`;
  const band = mode === "auto" ? `class="cap-band"` : `fill="${cap.band}"`;
  const eye = (cx: number, px: number) =>
    `<ellipse cx="${cx}" cy="100" rx="17" ry="18.5" fill="#fff"/><ellipse cx="${px}" cy="103" rx="7.2" ry="10.5" fill="${C.ink}"/><circle cx="${px - 5.2}" cy="93.8" r="4.4" fill="#fff"/>`;
  return [
    mode === "auto"
      ? `<style>.cap-board{fill:${CAP.light.board};stroke:${CAP.light.edge}}.cap-band{fill:${CAP.light.band}}@media (prefers-color-scheme:dark){.cap-board{fill:${CAP.dark.board};stroke:${CAP.dark.edge}}.cap-band{fill:${CAP.dark.band}}}</style>`
      : "",
    `<g transform="rotate(-4 102 100)">`,
    `<g transform="rotate(-14 56 64)"><ellipse cx="56" cy="64" rx="16" ry="17" fill="${C.body}"/><ellipse cx="56" cy="64" rx="7.6" ry="8.6" fill="${C.cream}"/></g>`,
    `<g transform="rotate(16 149 61)"><ellipse cx="149" cy="61" rx="15" ry="16" fill="${C.shade}"/><ellipse cx="149" cy="61" rx="7.2" ry="8.2" fill="${C.cream}"/></g>`,
    `<path d="${HEAD}" transform="translate(102 98) skewX(-6) translate(-102 -98)" fill="${C.body}"/>`,
    eye(84, 89),
    eye(120, 115),
    `<path d="M96 126q6 5.1 12 0" fill="none" stroke="${C.ink}" stroke-width="3.4" stroke-linecap="round"/>`,
    `<g transform="rotate(-8 104 40)">`,
    `<path ${band} d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z"/>`,
    `<path ${board} stroke-width="3" stroke-linejoin="round" d="M104 22 150 36 104 50 58 36Z"/>`,
    `<path fill="none" stroke="${C.amber}" stroke-width="3.4" stroke-linecap="round" d="M104 36 140 40v16"/>`,
    `<rect x="135" y="54" width="10" height="11" rx="3" fill="${C.amber}"/>`,
    `<circle cx="104" cy="36" r="4.2" fill="${C.amber}"/>`,
    `</g></g>`,
  ].join("");
}

/** SVG logo lengkap (dipakai ikon aplikasi lewat data URI & oleh skrip pembuat file publik). */
export function logoMarkSvg(mode: "light" | "dark" | "auto" = "light", size?: number) {
  const dim = size ? ` width="${size}" height="${size}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}"${dim}>${logoMarkInner(mode)}</svg>`;
}
