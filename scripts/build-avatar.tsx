/**
 * Menulis ulang gambar avatar placeholder Maha dari sumber yang sama dengan maskot: `MahaFigure`
 * (src/components/MahaFlat.tsx) dengan `headOnly` + `level` (kepala saja: telinga, wajah, topi — tanpa lengan,
 * perut, kaki; tanpa kemiringan -4°) dihimpit ke dalam bulatan latar putih, tegak lurus (tidak miring). Wajah
 * (mata + senyum), telinga, dan topi toga memenuhi bulatan; putih hanya muncul di celah tepi. Dipakai `Avatar.tsx`
 * bila pengguna belum memasang foto profil.
 *
 *   npx tsx scripts/build-avatar.tsx < /dev/null
 *
 * Tiga varian ditulis:
 *  - `public/avatar-maha.png` / `.svg`       = varian utama "kepala maha tegak": `headOnly` + `level`, skala 0,68,
 *    tanpa rotasi, wajah (102,90) → (48,49).
 *  - `public/avatar-maha-face.png` / `.svg`  = varian lama close-up wajah miring (disimpan): crop `closeup`, skala
 *    0,86, putar −20°.
 *  - `public/avatar-maha-body.png` / `.svg`  = varian lama badan penuh terhimpit diagonal (disimpan): crop `full`,
 *    skala 0,56, putar −32°.
 * Ketiganya berlatar putih di dalam lingkaran dan transparan di luar. Setelah mengubah gambar, naikkan
 * `AVATAR_VERSION` di `src/components/Avatar.tsx`.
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

type Variant = { crop: "full" | "closeup"; headOnly?: boolean; level?: boolean; compose: string };

/** Isi `MahaFigure` tanpa penanda rig / kelas animasi (gambar statis). */
function figure(v: Variant) {
  return renderToStaticMarkup(
    <MahaFigure pose="wave" crop={v.crop} headOnly={v.headOnly} level={v.level} />,
  )
    .replace(/^<g data-rig="root"[^>]*>/, "")
    .replace(/<\/g>$/, "")
    .replace(/data-rig="[^"]*"/g, "")
    .replace(/data-shut[^>]*/g, "")
    .replace(/visibility="hidden"/g, "")
    .replace(/class="maha-wave"/g, "")
    .replace(/style="[^"]*"/g, "");
}

const R = 48;
/** Varian utama: kepala Maha tegak (headOnly + level), tanpa rotasi — mata, senyum, telinga, topi memenuhi bulatan. */
const HEAD: Variant = {
  crop: "full",
  headOnly: true,
  level: true,
  compose: "translate(48 49) scale(0.68) translate(-102 -90)",
};
/** Varian lama (disimpan): close-up wajah + topi miring memenuhi bulatan. */
const FACE: Variant = { crop: "closeup", compose: "translate(49 48) rotate(-20) scale(0.86) translate(-98 -91)" };
/** Varian lama (disimpan): badan penuh terhimpit diagonal. */
const BODY: Variant = { crop: "full", compose: "translate(48 48) rotate(-32) scale(0.56) translate(-102 -112)" };

/** SVG avatar 96×96 (bulatan putih + Maha terhimpit di dalamnya) untuk satu varian. */
export function avatarSvg(v: Variant) {
  const inner = paint(figure(v));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 96 96">
  <defs><clipPath id="avatar-clip"><circle cx="48" cy="48" r="${R}"/></clipPath></defs>
  <circle cx="48" cy="48" r="${R}" fill="#ffffff"/>
  <g clip-path="url(#avatar-clip)">
    <g transform="${v.compose}">${inner}</g>
  </g>
</svg>`;
}

async function write(name: string, v: Variant) {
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
  await write("avatar-maha", HEAD);
  await write("avatar-maha-face", FACE);
  await write("avatar-maha-body", BODY);
}
main();
