/**
 * Pratinjau maskot Maha v7 tanpa browser (aturan proyek: tanpa screenshot/Playwright). Merender SVG asli komponen
 * (MahaFlat / MahaRig) ke PNG dengan sharp, warna diambil dari token di src/app/globals.css (tema terang).
 *
 *   npx tsx scripts/maha-preview.tsx poses  <out.png>                    semua pose: seluruh badan + potongan pita
 *   npx tsx scripts/maha-preview.tsx frames <out.png> <pose> [t1,t2,…]   frame animasi rig di tiruan pita
 *
 * Contoh: npx tsx scripts/maha-preview.tsx frames tmp/exam.png exam 0.1,0.3,0.5,0.8,1.0,1.02,2.5
 * Lalu BUKA PNG-nya dan lihat dengan teliti (Read tool bisa menampilkan gambar). Tulis PNG ke folder tmp job/OS,
 * jangan ke repo. Jalankan dengan `< /dev/null` di Git Bash supaya tidak menunggu stdin.
 */
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import sharp, { type OverlayOptions } from "sharp";
import { MahaFlat, VIEW, type MahaPose, type MahaCrop } from "../src/components/MahaFlat";
import { MahaRig, rigSetup } from "../src/components/MahaRig";
import { createMahaRig, type RigPose } from "../src/lib/maha-rig";

(globalThis as unknown as { React: typeof React }).React = React;

// Token warna dari globals.css (blok :root pertama yang memuatnya = tema terang)
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const tokens = new Map<string, string>();
for (const m of css.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g)) if (!tokens.has(m[1])) tokens.set(m[1], m[2]);
const paint = (svg: string) => svg.replace(/var\((--[a-z0-9-]+)\)/g, (_, v: string) => tokens.get(v) ?? "#ff00ff");

// Semua pita = jingga solid (--primary-solid); pita pastel per halaman ditolak pemilik
const BAND_BG = tokens.get("--primary-solid") ?? "#c04a0e";
const BAND: Record<MahaPose, string> = {
  wave: BAND_BG,
  folder: BAND_BG,
  exam: BAND_BG,
  podium: BAND_BG,
  flame: BAND_BG,
  profile: BAND_BG,
  painting: BAND_BG,
  plan: BAND_BG,
  stand: BAND_BG,
};
const POSES = Object.keys(VIEW) as MahaPose[];

async function png(svg: string) {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** Satu gambar statis (pose + potongan) di atas latar polos. */
function still(pose: MahaPose, crop: MahaCrop, width: number, bg: string) {
  let m = paint(renderToStaticMarkup(<MahaFlat pose={pose} crop={crop} />)).replace('class="maha-wave"', "");
  const vb = m.match(/viewBox="([^"]+)"/)![1].split(" ").map(Number);
  const height = Math.round((width * vb[3]) / vb[2]);
  m = m.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"`);
  return m.replace(/>/, `><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${bg}"/>`);
}

/** Satu frame rig: transform tiap `data-rig` diganti dengan pose rig, lalu ditaruh di tiruan pita 460×250. */
function frame(pose: MahaPose, p: RigPose) {
  const base = paint(renderToStaticMarkup(<MahaRig pose={pose} />));
  const inner = base
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "")
    .replace(/data-rig="(\w+)"( transform="[^"]*")?/g, (_, k: keyof RigPose) => `data-rig="${k}"${p[k] ? ` transform="${p[k]}"` : ""}`)
    .replace(/visibility="hidden"/g, p.shut ? 'visibility="visible"' : 'visibility="hidden"')
    .replace(/data-spark="(\d+)"( visibility="[^"]*")?/g, (_, i: string) => `data-spark="${i}" visibility="${p.sparks?.[Number(i)] ? "visible" : "hidden"}"`);
  const crop: MahaCrop = pose === "wave" ? "closeup" : "band";
  const vb = VIEW[pose][crop]!.split(" ").map(Number);
  const W = 460, H = 250;
  // Dashboard: lebar 320, miring −6° di pojok; pita lain: lebar 190, kanan 32 (lihat MahaBandCorner/MahaBandSide)
  const w = pose === "wave" ? 320 : pose === "podium" ? 176 : pose === "profile" || pose === "painting" ? 240 : 190;
  const s = w / vb[2], h = vb[3] * s;
  const x = W - (pose === "wave" ? 4 : 32) - w, y = H - h + 12;
  const place = pose === "wave"
    ? `translate(${x + w} ${y + h}) rotate(-6) translate(${-w} ${-h}) scale(${s}) translate(${-vb[0]} ${-vb[1]})`
    : `translate(${x} ${y}) scale(${s}) translate(${-vb[0]} ${-vb[1]})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><clipPath id="c"><rect width="${W}" height="${H}" rx="28"/></clipPath></defs><g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${BAND[pose]}"/><g transform="${place}">${inner}</g></g></svg>`;
}

const label = (text: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="28"><rect width="120" height="28" rx="6" fill="#fff"/><text x="8" y="19" font-family="Arial" font-size="15">${text}</text></svg>`);

async function main() {
  const [mode, out, poseArg, timesArg] = process.argv.slice(2);
  if (!out || (mode !== "poses" && mode !== "frames")) {
    console.log("pakai: poses <out.png> | frames <out.png> <pose> [t1,t2,…]");
    process.exit(1);
  }
  const tiles: OverlayOptions[] = [];
  let width = 0, height = 0;
  if (mode === "poses") {
    let x = 0;
    for (const pose of POSES) {
      for (const crop of ["full", pose === "wave" ? "closeup" : "band"] as MahaCrop[]) {
        const img = await png(still(pose, crop, 300, crop === "full" ? "#ffffff" : BAND[pose]));
        height = Math.max(height, (await sharp(img).metadata()).height ?? 0);
        tiles.push({ input: img, left: x, top: 0 }, { input: label(`${pose} · ${crop}`), left: x + 6, top: 6 });
        x += 310;
      }
    }
    width = x;
  } else {
    const pose = (poseArg ?? "wave") as MahaPose;
    const times = (
      timesArg ??
      (pose === "wave"
        ? "0.3,0.85,1.6,2.27,2.31,2.9,3.4,4.5"
        : pose === "profile"
          ? "0.1,0.3,0.5,0.8,1.0,1.22,1.4,1.62,1.9,2.4,3.0"
          : pose === "painting"
            ? "0.1,0.3,0.5,0.8,1.0,1.45,2.1,3.0"
            : "0.1,0.3,0.5,0.8,1.0,1.02,2.5")
    ).split(",").map(Number);
    const setup = rigSetup(pose);
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5, setup });
    for (const [i, t] of times.entries()) {
      while (rig.time < t - 1e-6) rig.step(Math.min(1 / 60, t - rig.time));
      const left = (i % 4) * 470, top = Math.floor(i / 4) * 260;
      tiles.push({ input: await png(frame(pose, rig.pose())), left, top }, { input: label(`t=${t.toFixed(2)}s`), left: left + 8, top: top + 8 });
    }
    width = 470 * Math.min(4, times.length);
    height = 260 * Math.ceil(times.length / 4);
  }
  await sharp({ create: { width, height, channels: 4, background: "#eeeeee" } }).composite(tiles).png().toFile(out);
  console.log("tersimpan:", out);
}

main();
