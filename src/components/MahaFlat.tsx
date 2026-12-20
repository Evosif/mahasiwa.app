/**
 * Maskot Maha v7 (redesign 2026-12-18): badan kotak membulat oranye (sedikit condong) dengan telinga bulat ala beruang, perut krem,
 * tangan & kaki pendek bulat (tangan kiri melambai), topi toga kecil. Dua nada flat: anggota badan & telinga di
 * belakang lebih gelap. Tanpa garis tepi, tanpa gradasi.
 *
 * Wajah minimalis: mata ala moodboard beruang flat (bola putih dominan, pupil lonjong condong ke tengah,
 * kilau "gigitan" putih di pupil) + mulut senyum garis kecil. TIDAK ada moncong, hidung, atau pipi merona.
 *
 * Riwayat penolakan (jangan diulang): kubah tanpa tangan + mata melotot + mulut bergigi ("creepy, gak imut");
 * mata hitam penuh tanpa putih ("sampah"); mata putih besar + pupil bulat + moncong + pipi merona ("matanya jelek", "hilangin blush"); mata titik dengan
 * kelopak terpotong ala Tao (pemilik minta putihnya lebih dominan).
 *
 * Pose (badan & wajah selalu sama, hanya lengan + benda yang berbeda; satu pose per halaman):
 * - `wave`   Dashboard: satu tangan melambai di samping wajah.
 * - `folder` Mata Kuliah: memeluk map berisi kertas dengan dua tangan di depan perut.
 * - `exam`   Ujian: mengangkat lembar ujian bertanda centang tinggi-tinggi, tangan lain bertolak pinggang.
 * - `podium` Leaderboard: berdiri di balik balok podium "1", kedua lengan bersandar santai di atasnya (bukan pose selebrasi).
 * - `flame`  Streak: "menjaga api", api kecil di telapak tangan yang terangkat ke samping, tangan lain di perut.
 * - `profile` Profil: berpose untuk foto profil, satu tapak di pinggang, berdiri di samping kamera di atas tripod
 *   yang memotretnya; kilat kamera menyala dua kali dan Maha berkedip tiap kilatan, kepalanya menoleh sedikit ke
 *   kamera lalu menatap depan lagi. Adegan `profile` di rig: naik (tangan masuk ke pinggang), menoleh ke kamera,
 *   kilat + kedip, miring sedikit ke sisi lain, kilat + kedip lagi, lalu tenang. ("Panggung" khas halaman Profil =
 *   kamera tripod, seperti podium di Leaderboard.)
 * - `painting` (cadangan, disimpan): Maha di samping easel kayu melukis lukisan abstrak "daun & matahari" dengan
 *   kuas + palet (prinsip Gestalt Closure). Tidak dipakai di halaman (Adi Yaksa: lukisan tidak cocok untuk Profil);
 *   adegannya di rig tetap sama: naik, menoleh ke kanvas, mengecat tiga goresan, menatap depan. Tersedia di /maskot.
 *   (Versi kartu identitas di perut, kartu nama lanyard, dan potret mini-Maha yang literal sudah ditolak pemilik.)
 *
 * Warna dari token `--maha-*` / `--flat-*` (globals.css), sama di kedua tema. `MahaFigure` = isi gambar bersama
 * (dengan penanda `data-rig` untuk rig gerak MahaRig.tsx); `MahaFlat` = versi statis (tidak berkedip).
 * Pratinjau semua pose & ukuran: /maskot.
 */

import { BLINK_Y, SPARKS, type RigPose } from "@/lib/maha-rig";

/** Mata (moodboard beruang flat): bola putih besar yang hampir bersentuhan, pupil lonjong tegak condong ke tengah
 * (ke arah hidung), dan kilau berupa "gigitan" putih di sudut kiri atas pupil. */
export const EYES = [
  { cx: 84, px: 89 },
  { cx: 120, px: 115 },
];
export const EYE_Y = 100;
/**
 * Kilau "gigitan" putih di pupil = IRISAN lingkaran (pusat −5,2/−9,2, r 4,4 dari pusat pupil) dengan elips pupil
 * (rx 7,2, ry 10,5), bukan lingkaran putih utuh di atas pupil. Lingkaran utuh tampak sama selama pupil di tengah (sisanya
 * jatuh di putih mata), tapi saat pupil bergeser (lirikan / mata mengikuti kursor) bagiannya keluar ke kulit sebagai
 * bulatan putih. Busur luarnya memakai elips 0,6 lebih besar dari pupil (rx 7,8, ry 11,1) supaya menutup tepi pupil yang
 * dihaluskan (antialias); kalau persis di tepi pupil, tepi gelap itu mengintip sebagai garis tipis di sekeliling kilau.
 * Titik potong: (−1,173, −10,972) & (−6,912, −5,147).
 */
const PUPIL_BITE = "M-1.173 -10.972A4.4 4.4 0 0 1 -6.912 -5.147A7.8 11.1 0 0 1 -1.173 -10.972Z";

/**
 * Mulut senyum "gemoy" yang bisa berubah bentuk (morph) lewat rig: dua bentuk dengan perintah path yang SAMA (M + 6 × C),
 * tiap titik diinterpolasi. TUTUP = senyum garis biasa sebagai garis tebal 3,4 yang melengkung (sama dengan senyum
 * Maha di tempat lain, dihitung dari lengkung aslinya: tepi atas/bawah = offset ±1,7, ujung = setengah lingkaran), BUKA =
 * bentuk kacang merah tanpa sudut. m sedikit di atas 1 = mulut sedikit "mekar".
 */
const MOUTH_SHUT = [97.1, 124.7, 99.1, 126.4, 100, 126.85, 102, 126.85, 104, 126.85, 104.9, 126.4, 106.9, 124.7, 108.63, 123.24, 110.83, 125.83, 109.1, 127.3, 107.1, 129, 104, 130.25, 102, 130.25, 100, 130.25, 96.9, 129, 94.9, 127.3, 93.17, 125.83, 95.37, 123.24, 97.1, 124.7];
const MOUTH_OPEN = [95.4, 123, 98.4, 123, 99.8, 125, 102, 125, 104.2, 125, 105.6, 123, 108.6, 123, 111.6, 123, 113.2, 125.4, 112.3, 128.4, 110.8, 132.9, 106.7, 135.2, 102, 135.2, 97.3, 135.2, 93.2, 132.9, 91.7, 128.4, 90.8, 125.4, 92.4, 123, 95.4, 123];
export function mouthD(m: number) {
  const v = MOUTH_SHUT.map((a, i) => Math.round((a + (MOUTH_OPEN[i] - a) * m) * 100) / 100);
  let d = `M${v[0]} ${v[1]}`;
  for (let i = 2; i < v.length; i += 6) d += `C${v[i]} ${v[i + 1]} ${v[i + 2]} ${v[i + 3]} ${v[i + 4]} ${v[i + 5]}`;
  return `${d}Z`;
}
/** Lidah tumbuh dari dalam mulut bersama bukaan (skala dari titik dasar mulut). */
export const tongueT = (m: number) => `translate(102 135.4) scale(${Math.round(Math.max(0, Math.min(1, m)) * 1000) / 1000}) translate(-102 -135.4)`;

/** Tabung melengkung & meruncing (lengan/kaki): kurva kuadrat p0 → p1 → p2, tebal w0 di pangkal ke w2 di ujung,
 * kedua ujung bulat. Dihitung sekali saat modul dimuat. */
type Pt = [number, number];
export function limb(p0: Pt, p1: Pt, p2: Pt, w0: number, w2: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const len = Math.hypot(dx, dy);
    const w = (w0 + (w2 - w0) * t) / 2;
    left.push([x - (dy / len) * w, y + (dx / len) * w]);
    right.push([x + (dy / len) * w, y - (dx / len) * w]);
  }
  const d = `M${[...left, ...right.reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  // kotak pembatas (outline + kedua ujung bulat) untuk menaruh titik putar animasi tepat di pangkal (bahu)
  const xs = [...left, ...right].map((q) => q[0]).concat(p0[0] - w0 / 2, p0[0] + w0 / 2, p2[0] - w2 / 2, p2[0] + w2 / 2);
  const ys = [...left, ...right].map((q) => q[1]).concat(p0[1] - w0 / 2, p0[1] + w0 / 2, p2[1] - w2 / 2, p2[1] + w2 / 2);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pivot = `${(((p0[0] - minX) / (maxX - minX)) * 100).toFixed(1)}% ${(((p0[1] - minY) / (maxY - minY)) * 100).toFixed(1)}%`;
  return {
    d,
    pivot,
    start: { cx: p0[0], cy: p0[1], r: w0 / 2 },
    end: { cx: p2[0], cy: p2[1], r: w2 / 2 },
  };
}

export function Limb({
  shape,
  fill,
}: {
  shape: ReturnType<typeof limb>;
  fill: string;
}) {
  return (
    <>
      <path d={shape.d} fill={fill} />
      <circle {...shape.start} fill={fill} />
      <circle {...shape.end} fill={fill} />
    </>
  );
}

/** Kotak membulat dengan radius sudut berbeda-beda (sudut kuadratik = lebih "squircle"). */
function softRect(
  x: number,
  y: number,
  w: number,
  h: number,
  [tl, tr, br, bl]: [number, number, number, number],
) {
  return `M${x + tl} ${y}H${x + w - tr}Q${x + w} ${y} ${x + w} ${y + tr}V${y + h - br}Q${x + w} ${y + h} ${x + w - br} ${y + h}H${x + bl}Q${x} ${y + h} ${x} ${y + h - bl}V${y + tl}Q${x} ${y} ${x + tl} ${y}Z`;
}

// Bentuk dibuat sedikit "terdistorsi" ala referensi beruang flat: badan kotak membulat dengan sudut tak seragam &
// sedikit condong (skew), lengan melengkung seperti pisang & meruncing, kaki kecil yang turun hampir tegak lurus,
// telinga oval miring ke luar, seluruh badan miring sedikit. Wajah TIDAK ikut condong.
export const BODY_PATH = softRect(38, 49, 128, 134, [48, 54, 42, 46]);
const ARM_WAVE = limb([54, 126], [31, 121], [24, 89], 28, 24);
// Close-up: tangan diangkat lebih tinggi supaya tapaknya melambai tepat di samping wajah
export const ARM_WAVE_CLOSE = limb([52, 128], [24, 120], [20, 78], 28, 25);
export const ARM_REST = limb([150, 128], [171, 134], [170, 158], 27, 23);
/**
 * Kaki (2026-12-19, semua pose): dua tabung kecil yang turun hampir tegak lurus dari bawah badan, masing-masing sedikit
 * miring ke arah & panjang yang berbeda supaya tidak kaku (kaki depan sedikit ke kiri, kaki belakang lebih pendek & sedikit
 * ke kanan). Kaki lama berupa kacang yang mengangkang terlihat seperti gumpalan; kaki terpisah ala referensi beruang flat /
 * burung hantu menari juga dicoba di /maskot dan tidak dipakai.
 */
export const LEG_FRONT = limb([85, 178], [84.5, 187], [83, 195], 19, 18);
export const LEG_BACK = limb([115, 176], [116, 185], [118, 193], 19, 18);
// Pose map: kedua lengan turun melengkung ke tepi map, tapaknya menindih map
const ARM_HUG_L = limb([52, 128], [36, 152], [66, 172], 27, 23);
const ARM_HUG_R = limb([152, 128], [165, 153], [142, 174], 27, 23);
// Pose ujian: lengan terangkat tinggi memegang lembar ujian; lengan lain bertolak pinggang (siku menonjol)
const ARM_RAISE = limb([54, 124], [30, 108], [28, 68], 28, 24);
const ARM_HIP = limb([150, 124], [186, 140], [156, 164], 27, 22);
// Pose podium: kedua lengan turun lalu bersandar di tepi atas balok, tapaknya menindih tepi balok
const ARM_LEAN_L = limb([54, 128], [38, 150], [72, 151], 27, 24);
const ARM_LEAN_R = limb([150, 128], [167, 150], [134, 152], 27, 24);
// Pose streak: lengan depan menengadah ke samping (telapak di bawah api), lengan belakang melingkar ke perut
const ARM_FLAME = limb([54, 128], [26, 140], [20, 114], 28, 24);
const ARM_BELLY = limb([150, 128], [163, 154], [134, 160], 26, 22);
// Pose lukis (`painting`): lengan kanan memegang kuas ke arah kanvas (di dalam grup arm), lengan kiri melengkung
// memegang palet cat di depan perut kiri (digambar setelah perut, statis terhadap badan)
const ARM_BRUSH = limb([150, 128], [172, 140], [183, 136], 27, 23);
const ARM_PALETTE = limb([52, 128], [34, 148], [54, 162], 27, 23);
// Pose profil (`profile`): tapak kiri bertolak pinggang, cermin ARM_HIP (ujian) di sisi kiri; digambar DI BELAKANG
// badan dengan warna shade, jadi yang terlihat hanya siku yang menonjol keluar kiri (sama bersihnya dengan ujian)
const ARM_AKIMBO = limb([54, 124], [18, 140], [48, 164], 27, 22);
// Pose rencana (`plan`, kenalan): lengan depan turun melengkung lalu menahan kalender dari bawah di depan perut kiri;
// lengan belakang bertolak pinggang (ARM_HIP)
const ARM_PLAN = limb([54, 128], [24, 166], [64, 172], 27, 23);
/**
 * Lengan sorak sambutan Kenalan (pose `stand` tidak menggambar lengan; lengannya dari sini). Ala deformer Live2D: SATU
 * lengan yang bentuknya di-morph tiap frame dari pose santai (m = 0: sedikit terbuka ke samping, tapak setinggi
 * pinggang; versi tapak di sudut bawah badan terlihat "menggaruk pantat") ke pose "\ /" (m = 1). Titik siku & tapak
 * diinterpolasi sebagai sudut + panjang di sekitar bahu, jadi lengan berayun melengkung lewat samping. Dua set lengan
 * yang saling menggantikan (sembunyi-muncul) terlihat seperti frame terlompati ("buggy"). Lengan kanan = cermin di x 102.
 */
const ARM_REST_POSE = { p0: [54, 126], p1: [32, 128], p2: [24, 150], w0: 26, w2: 22 } as const;
const ARM_UP_POSE = { p0: [60, 134], p1: [30, 112], p2: [18, 74], w0: 25, w2: 21 } as const;
export function cheerArm(m: number, side: "L" | "R") {
  const k = Math.max(0, Math.min(1.1, m));
  const lerp = (a: number, b: number) => a + (b - a) * k;
  const p0: Pt = [lerp(ARM_REST_POSE.p0[0], ARM_UP_POSE.p0[0]), lerp(ARM_REST_POSE.p0[1], ARM_UP_POSE.p0[1])];
  const polar = (rest: readonly [number, number], up: readonly [number, number]): Pt => {
    const ra = Math.atan2(rest[1] - ARM_REST_POSE.p0[1], rest[0] - ARM_REST_POSE.p0[0]);
    let ua = Math.atan2(up[1] - ARM_UP_POSE.p0[1], up[0] - ARM_UP_POSE.p0[0]);
    if (ua < ra) ua += Math.PI * 2; // berayun lewat sisi luar (kiri), bukan lewat badan
    const a = lerp(ra, ua);
    const r = lerp(Math.hypot(rest[0] - ARM_REST_POSE.p0[0], rest[1] - ARM_REST_POSE.p0[1]), Math.hypot(up[0] - ARM_UP_POSE.p0[0], up[1] - ARM_UP_POSE.p0[1]));
    return [p0[0] + r * Math.cos(a), p0[1] + r * Math.sin(a)];
  };
  const p1 = polar(ARM_REST_POSE.p1, ARM_UP_POSE.p1);
  const p2 = polar(ARM_REST_POSE.p2, ARM_UP_POSE.p2);
  const flip = (p: Pt): Pt => (side === "R" ? [204 - p[0], p[1]] : p);
  return limb(flip(p0), flip(p1), flip(p2), lerp(ARM_REST_POSE.w0, ARM_UP_POSE.w0), lerp(ARM_REST_POSE.w2, ARM_UP_POSE.w2));
}

export type MahaPose = "wave" | "folder" | "exam" | "podium" | "flame" | "profile" | "painting" | "plan" | "stand";
export type MahaCrop = "full" | "closeup" | "band";

/** full = seluruh badan; closeup = kepala sampai dada (Dashboard); band = kepala sampai perut (pita halaman lain). */
export const VIEW: Record<MahaPose, Partial<Record<MahaCrop, string>>> = {
  wave: { full: "0 0 200 220", closeup: "0 12 196 158" },
  folder: { full: "0 0 200 220", band: "16 8 174 182" },
  exam: { full: "-30 0 230 220", band: "-28 2 220 188" },
  podium: { full: "16 0 174 236", band: "20 8 168 202" },
  flame: { full: "-16 0 216 220", band: "-14 14 204 180" },
  // profil: kanan ada kamera tripod; lukis: kanan ada easel, keduanya lebih lebar ke kanan dari badan
  profile: { full: "-4 0 256 220", band: "-6 6 260 188" },
  painting: { full: "-4 0 252 220", band: "-6 6 256 188" },
  plan: { full: "-4 0 212 220", band: "-2 6 208 188" },
  stand: { full: "8 8 188 202", band: "16 8 174 182" },
};

/** Titik putar & sudut awal "tangan" saat adegan masuk rig (`pop`), per pose selain wave. */
export const ARM_SETUP: Record<Exclude<MahaPose, "wave">, { armPivot: { x: number; y: number }; armFrom: number }> = {
  folder: { armPivot: { x: 104, y: 178 }, armFrom: 8 },
  exam: { armPivot: { x: 54, y: 124 }, armFrom: -72 },
  podium: { armPivot: { x: 104, y: 150 }, armFrom: 7 },
  flame: { armPivot: { x: 54, y: 128 }, armFrom: -58 },
  // tapak kiri berputar di bahu kiri: armFrom -48° = lengan menggantung ke bawah saat naik, lalu menekuk ke pinggang
  profile: { armPivot: { x: 54, y: 124 }, armFrom: -48 },
  // kuas berputar di bahu kanan Maha; armFrom 42° = kuas tergantung ke bawah saat naik, lalu terangkat ke kanvas
  painting: { armPivot: { x: 150, y: 128 }, armFrom: 42 },
  // kalender berayun naik dari bawah kiri ke depan perut
  plan: { armPivot: { x: 54, y: 128 }, armFrom: -38 },
  stand: { armPivot: { x: 54, y: 128 }, armFrom: 0 },
};

/**
 * Kedip rig: bola mata memipih ke garis bawahnya, lalu saat terpejam penuh diganti garis lengkung "∪" ini
 * (disembunyikan saat terbuka). Bukan kelopak yang digeser di atas mata (terlihat seperti lubang).
 */
const shutPath = (cx: number) => `M${cx - 13} ${BLINK_Y - 3}Q${cx} ${BLINK_Y + 6} ${cx + 13} ${BLINK_Y - 3}`;

/** Map flat (kuning seperti map kertas) berisi lembar kertas, sedikit miring. */
function Folder() {
  return (
    <g transform="rotate(-6 104 170)">
      <path fill="var(--flat-amber-deep)" d="M66 133h22a5 5 0 0 1 4.6 3l1.4 3.5H143a7 7 0 0 1 7 7V196H60v-56a7 7 0 0 1 6-7Z" />
      <g transform="rotate(4 106 150)">
        <rect x="74" y="137" width="62" height="46" rx="4" fill="#fff" />
        <rect x="82" y="146" width="34" height="4.6" rx="2.3" fill="var(--maha-paper-line)" />
        <rect x="82" y="155" width="44" height="4.6" rx="2.3" fill="var(--maha-paper-line)" />
      </g>
      <rect x="56" y="152" width="98" height="48" rx="8" fill="var(--flat-amber)" />
      <rect x="88" y="165" width="34" height="9" rx="4.5" fill="#fff" fillOpacity=".7" />
    </g>
  );
}

/** Balok podium juara 1 (biru flat, angka 1 putih), tegak lurus (tidak ikut miring badan). */
function PodiumBlock() {
  return (
    <g>
      <rect x="28" y="148" width="152" height="88" rx="12" fill="var(--flat-blue)" />
      <path d="M40 148h128a12 12 0 0 1 12 12H28a12 12 0 0 1 12-12Z" fill="var(--flat-blue-deep)" />
      <path d="M97 169 107 161v25" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Api streak di telapak tangan: lidah api kuning dengan inti krem (beda dari badan jingga Maha & pita jingga). */
function Flame() {
  return (
    <g transform="translate(20 108) rotate(-6) translate(-20 -108)">
      <path fill="var(--flat-amber)" d="M21 44c4 13 22 20 22 40a22 22 0 0 1-44 0c0-9 5-15 9.5-19.5.6 6 2.8 9.8 6.6 11.6C14 64 17 54 21 44Z" />
      <path fill="var(--flat-cream)" d="M20.5 77c1.7 5.6 10.2 9 10.2 18.5a10.2 10.2 0 0 1-20.4 0c0-5.6 3.3-8.7 5.6-11 .5 2.6 1.4 4.2 2.6 5.1.1-4.4.7-8.5 2-12.6Z" />
    </g>
  );
}

/** Lembar ujian: baris berisi centang hijau + garis, nilai bulat merah di pojok. */
function ExamSheet() {
  return (
    <g transform="rotate(-12 14 38)">
      {/* alas tipis supaya kertas putih tetap terbaca di latar putih */}
      <rect x="-10" y="7" width="52" height="66" rx="6" fill="var(--maha-paper-line)" />
      <rect x="-13" y="4" width="52" height="66" rx="6" fill="#fff" />
      <circle cx="27" cy="17" r="9" fill="var(--flat-red)" />
      <path d="M23 17.4l3 3 5.3-6" fill="none" stroke="#fff" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
      {[35, 47, 59].map((y) => (
        <g key={y}>
          <path d={`M-6 ${y}l3 3 5-5.8`} fill="none" stroke="var(--flat-green)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="7" y={y - 2.2} width={y === 47 ? 19 : 25} height="4.6" rx="2.3" fill="var(--maha-paper-line)" />
        </g>
      ))}
    </g>
  );
}

/**
 * Easel kayu dengan lukisan ABSTRAK "daun & matahari" di kanvas (prinsip Gestalt Closure: bentuk yang belum utuh
 * tetap terbaca utuh oleh mata karena otak menutup celahnya):
 *  - daun hijau di kiri-bawah (dua lengkung bertemu runcing) → bentuk daun utuh;
 *  - matahari amber di kanan-atas yang separuh tertutup goresan biru → lingkaran dilengkapi sendiri oleh pembaca;
 *  - goresan biru melengkung (terbuka ujungnya) + aksen merah melengkung di kanan-bawah yang ujungnya disentuh kuas.
 * Cukup empat bentuk datar tanpa garis detail; warnanya sama dengan cat di palet Maha (merah, biru, hijau, krem).
 * Digambar di dalam root (tidak ikut miring -4° badan) dan sebelum badan supaya Maha & kuasnya berada di depan
 * kanvas. Kertas kanvas diberi alas abu tipis.
 */
function Easel() {
  return (
    <g>
      {/* kaki belakang & dua kaki depan A-frame (di belakang kanvas) */}
      <path d="M202 140 208 198" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="7" strokeLinecap="round" />
      <path d="M170 94 158 198" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="8" strokeLinecap="round" />
      <path d="M232 94 246 198" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="8" strokeLinecap="round" />
      {/* kanvas: alas abu tipis + lembar putih */}
      <rect x="161" y="67" width="84" height="78" rx="9" fill="var(--maha-paper-line)" />
      <rect x="158" y="64" width="84" height="78" rx="9" fill="#fff" />
      {/* penjepit atas */}
      <rect x="194" y="55" width="12" height="14" rx="3" fill="var(--flat-amber-deep)" />
      {/* bidang lukisan: latar krem lembut di dalam kanvas (varian C2, "daun & matahari", abstrak 4 bentuk) */}
      <rect x="162" y="68" width="76" height="70" rx="5" fill="var(--flat-cream)" />
      {/* daun hijau di kiri-bawah: dua lengkung yang bertemu runcing di ujung (closure: bentuk daun utuh) */}
      <path d="M168 126C172 112 186 104 204 108C200 122 186 132 168 126Z" fill="var(--flat-green)" />
      {/* matahari amber di kanan-atas: separuh tertutup goresan biru (lingkaran tetap terbaca utuh) */}
      <circle cx="216" cy="92" r="11" fill="var(--flat-amber)" />
      {/* goresan biru melengkung menyilang matahari dari kiri ke kanan atas */}
      <path d="M196 88C206 98 218 100 232 94" fill="none" stroke="var(--flat-blue)" strokeWidth="7" strokeLinecap="round" />
      {/* aksen merah melengkung di kanan-bawah; ujung kanannya tepat di ujung kuas Maha */}
      <path d="M210 110C218 104 228 106 230 116" fill="none" stroke="var(--flat-red)" strokeWidth="5.5" strokeLinecap="round" />
      {/* rak kanvas */}
      <rect x="150" y="140" width="104" height="10" rx="5" fill="var(--flat-amber)" />
    </g>
  );
}

/**
 * Kalender meja (pose `plan`, layar rencana belajar di Kenalan): lembar putih dengan pita merah + dua cincin, kotak hari
 * jingga (hari belajar yang dijadwalkan) dan satu hari bercentang hijau. Miring sedikit, alas abu tipis supaya kertas putih
 * tetap terbaca di latar putih. Dipegang tapak kiri dari bawah, menutupi perut kiri (kontras dengan badan jingga).
 */
function Planner() {
  // kotak lokal 56×50 (pita merah 0..13), diletakkan di depan perut kiri-bawah
  const cells: [number, number, "on" | "done" | "off"][] = [
    [18, 24, "on"], [31, 24, "on"], [44, 24, "off"],
    [18, 37, "off"], [31, 37, "done"], [44, 37, "on"],
  ];
  return (
    <g transform="translate(62 140) rotate(-8 28 25)">
      <rect x="3" y="3" width="56" height="50" rx="8" fill="var(--maha-paper-line)" />
      <rect width="56" height="50" rx="8" fill="#fff" />
      <path fill="var(--flat-red)" d="M8 0h40a8 8 0 0 1 8 8v6H0V8a8 8 0 0 1 8-8Z" />
      <rect x="12" y="-5" width="6" height="11" rx="3" fill="var(--flat-red-deep)" />
      <rect x="38" y="-5" width="6" height="11" rx="3" fill="var(--flat-red-deep)" />
      {cells.map(([x, y, k]) => (
        <g key={`${x}-${y}`}>
          <rect x={x - 4.8} y={y - 4.8} width="9.6" height="9.6" rx="3" fill={k === "on" ? "var(--flat-orange)" : k === "done" ? "var(--flat-green)" : "var(--maha-paper-line)"} />
          {k === "done" && <path d={`M${x - 2.6} ${y + 0.2}l1.8 1.8 3.4-3.8`} fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      ))}
    </g>
  );
}

/** Kuas cat di tapak tangan kanan: gagang kayu, ujung bulu merah yang menyentuh ujung cincin merah di kanvas. */
function Brush() {
  return (
    <g>
      <path d="M176 141 224 108" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M221 111c2-2 6-2 9 1s2 7 0 9Z" fill="var(--flat-red)" />
    </g>
  );
}

/** Palet cat di tangan kiri: kayu amber dengan empat blok cat dan lubang jempol. */
function Palette() {
  return (
    <g transform="rotate(-10 58 166)">
      <ellipse cx="58" cy="166" rx="24" ry="15" fill="var(--flat-amber)" />
      <ellipse cx="67" cy="169" rx="4.2" ry="3.2" fill="var(--flat-amber-deep)" />
      <circle cx="45" cy="160" r="3.2" fill="var(--flat-red)" />
      <circle cx="53" cy="157" r="3.2" fill="var(--flat-blue)" />
      <circle cx="43" cy="168" r="3.2" fill="var(--flat-green)" />
      <circle cx="50" cy="173" r="3.2" fill="var(--flat-cream)" />
    </g>
  );
}

/** Kilau kecil 4 sudut (sparkle) berpusat di (0,0), ukuran dasar ±8 unit. */
const SPARK_PATH = "M0 -8c1 4.2 3.8 7 8 8-4.2 1-7 3.8-8 8-1-4.2-3.8-7-8-8 4.2-1 7-3.8 8-8Z";
/** Skala tiap kilau (spark1..6) supaya ukurannya beda-beda & terasa alami. */
const SPARK_SCALE = [0.85, 0.6, 0.7, 0.75, 0.55, 0.65];
/** Warna tiap kilau berselang krem & amber (kontras di pita jingga maupun dekat kamera navy). */
const SPARK_FILL = ["var(--flat-cream)", "var(--flat-amber)", "var(--flat-cream)", "var(--flat-amber)", "var(--flat-cream)", "var(--flat-amber)"];

/**
 * "Panggung" Profil: kamera flat warna topi toga di atas tripod kayu, di kanan Maha, sedang memotret.
 * Kamera = badan navy (`--maha-cap`) dengan gelendong atas + tombol jepret amber, lensa bundar biru di kiri
 * (menghadap Maha), strip pegangan; tripod = tiga kaki amber tua + leher amber. Enam kilau kecil (sparkle) di
 * sekitar kamera adalah elemen `data-spark="0..6"` yang tersembunyi secara default dan muncul-hilang saat jepretan
 * (rig menyetel `visibility` + transform skala; lihat `SPARKS` di maha-rig.ts). Digambar di dalam root sebelum badan
 * supaya Maha di depan, dan tidak ikut miring -4° badan.
 */
function CameraStage() {
  return (
    <g>
      {/* tripod: kaki kiri, kanan, dan belakang + leher */}
      <path d="M208 136 190 198M220 136 238 198M214 148v46" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="7" strokeLinecap="round" />
      <rect x="207" y="125" width="14" height="12" rx="3.5" fill="var(--flat-amber)" />
      {/* badan kamera (sedikit miring) */}
      <g transform="rotate(-4 214 106)">
        <rect x="204" y="76" width="20" height="12" rx="4" fill="var(--maha-cap-band)" />
        <rect x="188" y="84" width="52" height="44" rx="11" fill="var(--maha-cap)" />
        <rect x="226" y="92" width="8" height="28" rx="4" fill="var(--maha-cap-band)" />
        <rect x="227" y="77" width="10" height="7" rx="2.5" fill="var(--flat-amber)" />
        <circle cx="196" cy="106" r="15" fill="var(--flat-blue-deep)" />
        <circle cx="196" cy="106" r="10" fill="var(--flat-blue)" />
        <circle cx="192" cy="102" r="3.2" fill="#fff" />
      </g>
      {/* kilau kecil (sparkle) di sekitar kamera: tersembunyi saat diam, muncul-hilang bergantian saat jepret */}
      {SPARKS.map((sp, i) => (
        <g key={i} data-spark={i} visibility="hidden">
          <path d={SPARK_PATH} transform={`translate(${sp.x} ${sp.y}) scale(${SPARK_SCALE[i]})`} fill={SPARK_FILL[i]} />
        </g>
      ))}
    </g>
  );
}

/**
 * Isi gambar Maha (tanpa <svg>). Bagian ber-`data-rig` digerakkan MahaRig; `start` = transform awal adegan rig
 * (kosong = pose akhir, juga untuk versi statis).
 * `headOnly` = hanya kepala (telinga, badan, wajah, topi) tanpa lengan, perut, dan kaki, dipakai avatar
 * placeholder; `level` = tanpa kemiringan -4° badan (wajah tegak lurus). Keduanya tidak memengaruhi halaman/rig.
 */
export function MahaFigure({
  pose = "wave",
  crop = "full",
  start,
  staticWave,
  headOnly = false,
  level = false,
  smile,
  mouthClipId = "maha-mouth-clip",
}: {
  /** id clipPath mulut senyum "happy"; beri id lain bila dua Maha tersenyum ada di satu halaman */
  mouthClipId?: string;
  pose?: MahaPose;
  crop?: MahaCrop;
  start?: Partial<RigPose>;
  staticWave?: boolean;
  headOnly?: boolean;
  level?: boolean;
  /** `happy` = senyum "gemoy" (hero landing): mulut terbuka bentuk kacang merah + lidah; mata tetap seperti biasa */
  smile?: "happy";
}) {
  const waveArm = crop === "closeup" ? ARM_WAVE_CLOSE : ARM_WAVE;
  const arm = (
    <g
      data-rig="arm"
      transform={start?.arm || undefined}
      className={staticWave && pose === "wave" ? "maha-wave" : undefined}
      style={staticWave && pose === "wave" ? { transformOrigin: waveArm.pivot } : undefined}
    >
      {pose === "wave" && <Limb shape={waveArm} fill="var(--maha-body)" />}
      {pose === "exam" && (
        <>
          <ExamSheet />
          <Limb shape={ARM_RAISE} fill="var(--maha-body)" />
        </>
      )}
      {pose === "folder" && (
        <>
          <Folder />
          <Limb shape={ARM_HUG_R} fill="var(--maha-shade)" />
          <Limb shape={ARM_HUG_L} fill="var(--maha-body)" />
        </>
      )}
      {pose === "podium" && (
        <>
          <Limb shape={ARM_LEAN_R} fill="var(--maha-shade)" />
          <Limb shape={ARM_LEAN_L} fill="var(--maha-body)" />
        </>
      )}
      {pose === "flame" && (
        <>
          <Flame />
          <Limb shape={ARM_FLAME} fill="var(--maha-body)" />
        </>
      )}
      {pose === "plan" && (
        <>
          <Planner />
          <Limb shape={ARM_PLAN} fill="var(--maha-body)" />
        </>
      )}
      {pose === "painting" && (
        <>
          <Brush />
          <Limb shape={ARM_BRUSH} fill="var(--maha-body)" />
        </>
      )}
    </g>
  );
  const podium = pose === "podium";
  const belly = <ellipse cx="103" cy="160" rx="30" ry="18" transform="rotate(-3 103 160)" fill="var(--maha-cream)" />;
  return (
    <g data-rig="root" transform={start?.root || undefined}>
      {/* kamera tripod (profile) / easel (painting) berdiri tegak di samping Maha, tidak ikut miring -4° badan */}
      {pose === "profile" && <CameraStage />}
      {pose === "painting" && <Easel />}
      <g transform={level ? undefined : "rotate(-4 102 200)"}>
        <g data-rig="body">
          {!headOnly && pose === "wave" && <Limb shape={ARM_REST} fill="var(--maha-shade)" />}

          {!headOnly && (pose === "exam" || pose === "plan") && <Limb shape={ARM_HIP} fill="var(--maha-shade)" />}
          {!headOnly && pose === "profile" && (
            <>
              <Limb shape={ARM_REST} fill="var(--maha-shade)" />
              <Limb shape={ARM_AKIMBO} fill="var(--maha-shade)" />
            </>
          )}
          {!headOnly && <Limb shape={LEG_BACK} fill="var(--maha-shade)" />}
          {!headOnly && <Limb shape={LEG_FRONT} fill="var(--maha-body)" />}
          <g data-rig="earL">
            <g transform="rotate(-14 56 64)">
              <ellipse cx="56" cy="64" rx="16" ry="17" fill="var(--maha-body)" />
              <ellipse cx="56" cy="64" rx="7.6" ry="8.6" fill="var(--maha-cream)" />
            </g>
          </g>
          <g data-rig="earR">
            <g transform="rotate(16 149 61)">
              <ellipse cx="149" cy="61" rx="15" ry="16" fill="var(--maha-shade)" />
              <ellipse cx="149" cy="61" rx="7.2" ry="8.2" fill="var(--maha-cream)" />
            </g>
          </g>
          <path d={BODY_PATH} transform="translate(102 116) skewX(-6) translate(-102 -116)" fill="var(--maha-body)" />
          {/* map menutupi perut; kartu nama profil menempel di depan perut; lengan menyapa / lembar ujian
              menggantung di balik perut saat adegan masuk */}
          {headOnly ? null : podium ? null : pose === "folder" || pose === "plan" ? (
            <>
              {belly}
              {arm}
            </>
          ) : pose === "painting" ? (
            <>
              {arm}
              {belly}
              <Palette />
              <Limb shape={ARM_PALETTE} fill="var(--maha-body)" />
            </>
          ) : pose === "flame" ? (
            <>
              {arm}
              {belly}
              <Limb shape={ARM_BELLY} fill="var(--maha-shade)" />
            </>
          ) : (
            <>
              {arm}
              {belly}
            </>
          )}
          <g data-rig="face">
            {EYES.map((e, i) => (
              <g key={e.cx}>
                <g data-rig={i ? "eyeR" : "eyeL"}>
                  <ellipse cx={e.cx} cy={EYE_Y} rx="17" ry="18.5" fill="#fff" />
                  <g data-rig="pupil">
                    <ellipse cx={e.px} cy={EYE_Y + 3} rx="7.2" ry="10.5" fill="var(--maha-ink)" />
                    <path transform={`translate(${e.px} ${EYE_Y + 3})`} d={PUPIL_BITE} fill="#fff" />
                  </g>
                </g>
                <path data-shut visibility="hidden" d={shutPath(e.cx)} fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
                {/* mata senang "> <" (rig adegan `wake`), tersembunyi kecuali saat bersorak */}
                <path
                  data-joy
                  visibility="hidden"
                  d={i ? `M${e.cx + 8} ${EYE_Y - 9}L${e.cx - 6} ${EYE_Y}L${e.cx + 8} ${EYE_Y + 9}` : `M${e.cx - 8} ${EYE_Y - 9}L${e.cx + 6} ${EYE_Y}L${e.cx - 8} ${EYE_Y + 9}`}
                  fill="none"
                  stroke="var(--maha-ink)"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}
            {smile === "happy" ? (
              <g>
                {/* mulut bentuk kacang merah seperti referensi pemilik, simetris & lurus, tanpa sudut. Rig (`mouth`) mengubah
                    bentuknya dari senyum garis (tinta) ke terbuka (merah tua) dengan pegas: path [data-mouth] di-morph,
                    lapisan tinta & merah bergantian, lidah tumbuh dari dalam dan dipotong bentuk mulut */}
                <defs>
                  <clipPath id={mouthClipId}>
                    <path data-mouth d={mouthD(start?.mouth ?? 1)} />
                  </clipPath>
                </defs>
                <path data-mouth data-mouth-ink d={mouthD(start?.mouth ?? 1)} fill="var(--maha-ink)" opacity={1 - Math.min(1, start?.mouth ?? 1)} />
                <path data-mouth data-mouth-red d={mouthD(start?.mouth ?? 1)} fill="var(--maha-mouth)" opacity={Math.min(1, start?.mouth ?? 1)} />
                {/* pemotong di grup (bukan di elips): clipPath ikut ruang koordinat elemennya, jadi kalau dipasang di elips yang
                    diskalakan, pemotongnya ikut mengecil dan lidah kecil muncul di luar mulut */}
                <g clipPath={`url(#${mouthClipId})`}>
                  <ellipse data-tongue cx="102" cy="135.6" rx="7" ry="6.2" fill="var(--maha-tongue)" transform={tongueT(start?.mouth ?? 1)} />
                </g>
              </g>
            ) : (
              <path d="M96 126q6 5.1 12 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
            )}
          </g>
          <g data-rig="cap">
            <g transform="rotate(-8 104 40)">
              <path fill="var(--maha-cap-band)" d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z" />
              <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
              <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M104 36 140 40" />
              <g data-rig="tassel">
                <path fill="none" stroke="var(--flat-amber)" strokeWidth="3.4" strokeLinecap="round" d="M140 40v16" />
                <rect x="135" y="54" width="10" height="11" rx="3" fill="var(--flat-amber)" />
              </g>
              <circle cx="104" cy="36" r="4.2" fill="var(--flat-amber)" />
            </g>
          </g>
        </g>
      </g>
      {/* podium: balok di depan badan, lengan di depan balok. data-rig="body" dipakai lagi (rig mengisi semua
          elemen bernama sama) supaya lengan ikut miring/squash bersama badan; balok sendiri tidak ikut. */}
      {podium && (
        <>
          <PodiumBlock />
          <g transform="rotate(-4 102 200)">
            <g data-rig="body">{arm}</g>
          </g>
        </>
      )}
    </g>
  );
}

/** Maha statis (server-safe). Pose `wave` melambai sekali lewat CSS (.maha-wave). */
export function MahaFlat({
  className,
  style,
  title,
  pose = "wave",
  crop = "full",
  smile,
}: {
  pose?: MahaPose;
  crop?: MahaCrop;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  smile?: "happy";
}) {
  return (
    <svg
      viewBox={VIEW[pose][crop] ?? VIEW[pose].full}
      overflow="visible"
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <MahaFigure pose={pose} crop={crop} staticWave smile={smile} />
    </svg>
  );
}
