/**
 * Menulis ulang gambar avatar placeholder Maha (public/avatar-maha.png) dari sumber yang sama dengan maskot:
 * `MahaFigure` (src/components/MahaFlat.tsx) dengan potongan close-up, dihimpit ke dalam bulatan latar putih
 * sehingga wajah, telinga, dan topi tiba-tiba memenuhi lingkaran (clipped). Dipakai `Avatar.tsx` bila pengguna
 * belum memasang foto profil.
 *
 *   npx tsx scripts/build-avatar.tsx < /dev/null
 *
 * Komposisi (koordinat viewBox 96×96): crop `closeup` (viewBox maskot 0 12 196 158, pusat 98,91) diskalakan 0,86,
 * diputar −20°, lalu digeser supaya pusatnya di (49,48); badan Maha yang lebih besar dari lingkaran dipotong rapi
 * oleh clipPath lingkaran r 48 (efek "terhimpit": wajah, telinga, dan topi memenuhi bulatan; sisa latar putih hanya
 * celah kecil di tepi). Latar putih `#ffffff`, di luar lingkaran transparan (sudut dibulatkan oleh CSS `rounded-full`
 * juga). Setelah mengubah gambar, naikkan `?v=` di `src/components/Avatar.tsx`.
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

// closeup viewBox maskot = "0 12 196 158" → pusat (98, 91); full = "0 0 200 220" → pusat badan (102, 112)
const R = 48;
const COMPOSE = `translate(49 48) rotate(-20) scale(0.86) translate(-98 -91)`;

/** SVG avatar 96×96 (bulatan putih + Maha close-up terhimpit di dalamnya). */
export function avatarSvg() {
  const inner = paint(figure("closeup"));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 96 96">
  <defs><clipPath id="avatar-clip"><circle cx="48" cy="48" r="${R}"/></clipPath></defs>
  <circle cx="48" cy="48" r="${R}" fill="#ffffff"/>
  <g clip-path="url(#avatar-clip)">
    <g transform="${COMPOSE}">
      <g transform="rotate(-4 102 200)">${inner}</g>
    </g>
  </g>
</svg>`;
}

async function main() {
  const svg = avatarSvg();
  const outPng = new URL("../public/avatar-maha.png", import.meta.url);
  const outSvg = new URL("../public/avatar-maha.svg", import.meta.url);
  writeFileSync(
    outSvg,
    `<!-- Avatar placeholder Maha (2026-12-19). Dibuat oleh scripts/build-avatar.tsx dari MahaFigure (src/components/MahaFlat.tsx); jangan disunting langsung. -->\n${svg}\n`,
  );
  await sharp(Buffer.from(svg))
    .resize(256, 256)
    .png()
    .toFile(outPng.pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  console.log("avatar ditulis:", outPng.pathname, outSvg.pathname);
}
main();
