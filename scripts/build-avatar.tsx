/**
 * Menulis ulang gambar avatar placeholder Maha dari sumber yang sama dengan maskot: `MahaFigure`
 * (src/components/MahaFlat.tsx) dihimpit ke dalam bulatan latar putih sehingga seluruh badan Maha (kepala,
 * telinga, topi, perut krem, lengan melambai, kaki) masih terlihat tetapi terpotong rapi oleh lingkaran — seperti
 * ilustrasi karakter yang "dipaskan" ke dalam frame. Dipakai `Avatar.tsx` bila pengguna belum memasang foto profil.
 *
 *   npx tsx scripts/build-avatar.tsx < /dev/null
 *
 * Dua varian ditulis:
 *  - `public/avatar-maha.png` / `.svg`       = varian utama "badan penuh terhimpit": crop `full` (pusat 102,112),
 *    skala 0,56, putar −32°, geser ke (48,48); seluruh badan masuk lingkaran dengan sudut diagonal, sisi kanan
 *    (lengan melambai) menyentuh tepi bulatan.
 *  - `public/avatar-maha-face.png` / `.svg`  = varian lama "wajah close-up" (disimpan): crop `closeup` (pusat 98,91),
 *    skala 0,86, putar −20°, geser ke (49,48) — wajah + topi memenuhi bulatan, badan hampir tak terlihat.
 * Keduanya berlatar putih di dalam lingkaran dan transparan di luar (CSS `rounded-full` juga membulatkan sudut).
 * Setelah mengubah gambar, naikkan `AVATAR_VERSION` di `src/components/Avatar.tsx`.
 */
import React from "react";
import { readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { MahaFigure } from "../src/components/MahaFlat";

(globalThis as unknown as { React: typeof React }).React = React;

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const tokens = new Map<string, string>();
for (const m of css.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) if (!tokens.has(m[1])) tokens.set(m[1], m[2]);
const paint = (svg: string) => svg.replace(/var\((--[a-z0-9-]+)\)/g, (_, v: string) => tokens.get(v) ?? "#ff00ff");

/** Isi `MahaFigure` tanpa penanda rig / kelas animasi (gambar statis). */
function figure(crop: "full" | "closeup") {
  return renderToStaticMarkup(<MahaFigure pose="wave" crop={crop} />)
    .replace(/^<g data-rig="root"[^>]*>/, "")
    .replace(/<\/g>$/, "")
    .replace(/data-rig="[^"]*"/g, "")
    .replace(/data-shut[^>]*/g, "")
    .replace(/visibility="hidden"/g, "")
    .replace(/class="maha-wave"/g, "")
    .replace(/style="[^"]*"/g, "");
}

const R = 48;
/** Varian utama: badan penuh terhimpit (badan cenderung diagonal, lengan kanan menyentuh tepi bulatan). */
const FULL = { crop: "full" as const, compose: "translate(48 48) rotate(-32) scale(0.56) translate(-102 -112)" };
/** Varian lama (disimpan): close-up wajah + topi memenuhi bulatan. */
const FACE = { crop: "closeup" as const, compose: "translate(49 48) rotate(-20) scale(0.86) translate(-98 -91)" };

/** SVG avatar 96×96 (97×97 viewBox: 96 + 1px ruang agar ujung stroke tak terpotong) untuk satu varian. */
export function avatarSvg(v: { crop: "full" | "closeup"; compose: string }) {
  const inner = paint(figure(v.crop));
  // Rotasi -4° seluruh badan sudah ada di dalam figure? Tidak: `MahaFigure` membungkusnya dengan rotate(-4 102 200);
  // karena kita hanya membuang atribut data-rig, <g rotate(-4)> tetap ada di markup — jangan diputar dua kali.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 96 96">
  <defs><clipPath id="avatar-clip"><circle cx="48" cy="48" r="${R}"/></clipPath></defs>
  <circle cx="48" cy="48" r="${R}" fill="#ffffff"/>
  <g clip-path="url(#avatar-clip)">
    <g transform="${v.compose}">${inner}</g>
  </g>
</svg>`;
}

async function write(name: string, v: { crop: "full" | "closeup"; compose: string }) {
  const svg = avatarSvg(v);
  const outSvg = new URL(`../public/${name}.svg`, import.meta.url);
  const outPng = new URL(`../public/${name}.png`, import.meta.url);
  writeFileSync(
    outSvg,
    `<!-- Avatar placeholder Maha (${name}, 2026-12-19). Dibuat oleh scripts/build-avatar.tsx dari MahaFigure (src/components/MahaFlat.tsx); jangan disunting langsung. -->\n${svg}\n`,
  );
  await sharp(Buffer.from(svg))
    .resize(256, 256)
    .png()
    .toFile(outPng.pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  console.log("avatar ditulis:", name);
}

async function main() {
  await write("avatar-maha", FULL);
  await write("avatar-maha-face", FACE);
}
main();
