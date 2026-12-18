/**
 * Menulis ulang semua file logo dari satu sumber (src/lib/logo-mark.ts): public/logo-mark-light.svg,
 * logo-mark-dark.svg, favicon.svg (topi ikut tema browser), logo-light.svg, logo-dark.svg (kepala + tulisan),
 * dan src/app/favicon.ico (16 + 32 px, versi terang).
 *
 *   npx tsx scripts/build-logo.tsx < /dev/null
 *
 * Setelah mengubah logo: naikkan `?v=` di src/app/layout.tsx dan src/components/Logo.tsx (cache browser).
 */
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { LOGO_VIEWBOX, logoMarkInner, logoMarkSvg } from "../src/lib/logo-mark";

const root = new URL("../", import.meta.url);
const out = (p: string) => new URL(p, root);
const NOTE =
  "<!-- Logo v8 = kepala Maha v7 (2026-12-18). Dibuat oleh scripts/build-logo.tsx dari src/lib/logo-mark.ts; jangan disunting langsung. Logo sebelumnya: backup/logo-v6/ … backup/logo-lama/ -->";

const mark = (mode: "light" | "dark" | "auto") =>
  logoMarkSvg(mode).replace(">", `>${NOTE}`);
writeFileSync(out("public/logo-mark-light.svg"), mark("light") + "\n");
writeFileSync(out("public/logo-mark-dark.svg"), mark("dark") + "\n");
writeFileSync(out("public/favicon.svg"), mark("auto") + "\n");

// Kepala + tulisan "mahasiswa.app": baris <text> diambil dari file lama (warna tulisan per tema)
for (const theme of ["light", "dark"] as const) {
  const file = out(`public/logo-${theme}.svg`);
  const text = readFileSync(file, "utf8").match(/<text[\s\S]*?<\/text>/)![0];
  writeFileSync(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 188 32" fill="none">${NOTE}<svg x="0" y="0" width="32" height="32" viewBox="${LOGO_VIEWBOX}">${logoMarkInner(theme)}</svg>${text}</svg>\n`,
  );
}

// favicon.ico berisi PNG 16 & 32 px (format ICO dengan gambar PNG di dalamnya)
async function writeIco() {
  const pngs = await Promise.all(
    [16, 32].map((s) =>
      sharp(Buffer.from(logoMarkSvg("light", s)))
        .png()
        .toBuffer(),
    ),
  );
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach((png, i) => {
    const s = [16, 32][i];
    const e = 6 + 16 * i;
    head.writeUInt8(s, e);
    head.writeUInt8(s, e + 1);
    head.writeUInt8(0, e + 2);
    head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  writeFileSync(out("src/app/favicon.ico"), Buffer.concat([head, ...pngs]));
  console.log("logo ditulis ulang");
}

writeIco();
