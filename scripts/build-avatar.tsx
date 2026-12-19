/**
 * Menulis ulang gambar avatar placeholder Maha dari sumber yang sama dengan maskot: `MahaFigure`
 * (src/components/MahaFlat.tsx) dengan `headOnly` + `level` (kepala saja: telinga, wajah, topi, tanpa lengan,
 * perut, kaki; tanpa kemiringan -4°) dihimpit ke dalam bulatan latar putih, tegak lurus (tidak miring). Wajah
 * (mata + senyum), telinga, dan topi toga memenuhi bulatan; putih hanya muncul di celah tepi. Dipakai `Avatar.tsx`
 * bila pengguna belum memasang foto profil.
 *
 *   npx tsx scripts/build-avatar.tsx < /dev/null
 *
 * Empat varian ditulis:
 *  - `public/avatar-maha.png` / `.svg`       = varian utama "kepala maha tegak": `headOnly` + `level`, skala 0,68,
 *    tanpa rotasi, wajah (102,90) → (48,49).
 *  - `public/avatar-maha-face.png` / `.svg`  = varian lama close-up wajah miring (disimpan): crop `closeup`, skala
 *    0,86, putar −20°.
 *  - `public/avatar-maha-body.png` / `.svg`  = varian lama badan penuh terhimpit diagonal (disimpan): crop `full`,
 *    skala 0,56, putar −32°.
 *  - `public/avatar-maha-squish.png` / `.svg` = varian "terhimpit di dalam lingkaran" (2026-12-19, referensi pemilik:
 *    karakter yang meringkuk terjepit di dalam kotak). Maha besar & miring −30°, sedikit penyet (skala 0,62 × 0,57,
 *    seperti ditekan dinding atas): topi tertekan & terpotong dinding atas, sisi kiri badan terpotong, tangan belakang
 *    menekan dinding kanan, kaki pendek menjejak dinding kanan-bawah. Lengan/kaki disusun sendiri di sini (`limb`),
 *    kepala/badan/wajah/topi dari `MahaFigure headOnly`, jadi wajah & warna tetap Maha v7. Bulatannya jingga muda
 *    (`--primary-soft`), bukan putih, dengan bibir tipis `--maha-cream` di atas Maha, supaya dinding bulatan tetap
 *    terlihat di latar putih dan Maha tampak berada di dalamnya.
 * Ketiganya berlatar putih di dalam lingkaran dan transparan di luar. Setelah mengubah gambar, naikkan
 * `AVATAR_VERSION` di `src/components/Avatar.tsx`.
 */
import React from "react";
import { readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { Limb, MahaFigure, limb } from "../src/components/MahaFlat";

(globalThis as unknown as { React: typeof React }).React = React;

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const tokens = new Map<string, string>();
for (const m of css.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) if (!tokens.has(m[1])) tokens.set(m[1], m[2]);
const paint = (svg: string) => svg.replace(/var\((--[a-z0-9-]+)\)/g, (_, v: string) => tokens.get(v) ?? "#ff00ff");

/** `bg` = warna bulatan (bawaan putih); `rim` = bingkai tipis di tepi bulatan, digambar DI ATAS Maha (bibir jendela). */
type Variant = { crop: "full" | "closeup"; headOnly?: boolean; level?: boolean; compose: string; parts?: () => string; bg?: string; rim?: string };

const clean = (s: string) =>
  s
    .replace(/data-rig="[^"]*"/g, "")
    .replace(/data-shut[^>]*/g, "")
    .replace(/visibility="hidden"/g, "")
    .replace(/class="[^"]*"/g, "")
    .replace(/style="[^"]*"/g, "");

/** Isi `MahaFigure` tanpa penanda rig / kelas animasi (gambar statis). */
function figure(v: Variant) {
  if (v.parts) return v.parts();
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
/** Varian utama: kepala Maha tegak (headOnly + level), tanpa rotasi, mata, senyum, telinga, topi memenuhi bulatan. */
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

type P = [number, number];
/** Kaki pendek dua ruas (pinggul → lutut → telapak), digambar di BELAKANG badan seperti kaki Maha biasa. */
function leg(hip: P, knee: P, foot: P, fill: string) {
  return (
    <>
      <Limb shape={limb(hip, [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2], knee, 27, 25)} fill={fill} />
      <Limb shape={limb(knee, [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2], foot, 25, 23)} fill={fill} />
    </>
  );
}
/** Varian "terhimpit di dalam lingkaran": lengan & kaki disusun sendiri, kepala/badan/wajah/topi dari MahaFigure. */
const SQUISH: Variant = {
  crop: "full",
  // bulatan jingga muda, bukan putih: di kartu/halaman putih bulatan putih menyatu dengan latar sehingga Maha yang
  // terpotong tampak seperti stiker berpotongan aneh; dinding bulatan harus terlihat supaya terbaca "terhimpit"
  bg: "var(--primary-soft)",
  // bibir bulatan krem di atas Maha: tepi bulatan terbaca di latar putih & Maha tampak berada "di dalam"
  rim: "var(--maha-cream)",
  compose: "translate(46 51) rotate(-30) scale(0.62 0.57) translate(-104 -116)",
  parts: () => {
    const behind = renderToStaticMarkup(
      <g>
        {/* tangan belakang menekan dinding kanan */}
        <Limb shape={limb([150, 126], [186, 118], [198, 94], 27, 23)} fill="var(--maha-shade)" />
        {leg([132, 170], [152, 182], [172, 188], "var(--maha-shade)")}
        {leg([110, 176], [128, 190], [150, 196], "var(--maha-body)")}
      </g>,
    );
    const head = renderToStaticMarkup(<MahaFigure pose="wave" headOnly level />);
    const belly = renderToStaticMarkup(<ellipse cx="103" cy="160" rx="30" ry="18" transform="rotate(-3 103 160)" fill="var(--maha-cream)" />);
    return clean(behind) + clean(head) + belly;
  },
};

/** SVG avatar 96×96 (bulatan putih + Maha terhimpit di dalamnya) untuk satu varian. */
export function avatarSvg(v: Variant) {
  const inner = figure(v);
  // token warna (`var(--…)`) diganti hex di seluruh SVG, termasuk warna bulatan `bg`
  return paint(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 96 96">
  <defs><clipPath id="avatar-clip"><circle cx="48" cy="48" r="${R}"/></clipPath></defs>
  <circle cx="48" cy="48" r="${R}" fill="${v.bg ?? "#ffffff"}"/>
  <g clip-path="url(#avatar-clip)">
    <g transform="${v.compose}">${inner}</g>
  </g>${v.rim ? `
  <circle cx="48" cy="48" r="${R - 1.2}" fill="none" stroke="${v.rim}" stroke-width="2.4"/>` : ""}
</svg>`);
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
  await write("avatar-maha-squish", SQUISH);
}
main();
