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
 * - `flame`  Streak: "menjaga api" — api kecil di telapak tangan yang terangkat ke samping, tangan lain di perut.
 * - `profile` Profil: berdiri di depan kanvas kayu (easel) dan melukis potret dirinya — satu tangan memegang kuas
 *   yang menyentuh kanvas, tangan lain memegang palet cat di depan perut. Adegan `profile` di rig: naik, menoleh ke
 *   kanvas, mengecat beberapa goresan, lalu menatap depan lagi. (Versi kartu identitas di perut & kartu nama
 *   lanyard ditolak pemilik; easel adalah "panggung" khas halaman ini seperti podium di Leaderboard.)
 *
 * Warna dari token `--maha-*` / `--flat-*` (globals.css), sama di kedua tema. `MahaFigure` = isi gambar bersama
 * (dengan penanda `data-rig` untuk rig gerak MahaRig.tsx); `MahaFlat` = versi statis (tidak berkedip).
 * Pratinjau semua pose & ukuran: /maskot.
 */

import { BLINK_Y, type RigPose } from "@/lib/maha-rig";

/** Mata (moodboard beruang flat): bola putih besar yang hampir bersentuhan, pupil lonjong tegak condong ke tengah
 * (ke arah hidung), dan kilau berupa "gigitan" putih di sudut kiri atas pupil. */
export const EYES = [
  { cx: 84, px: 89 },
  { cx: 120, px: 115 },
];
export const EYE_Y = 100;

/** Tabung melengkung & meruncing (lengan/kaki): kurva kuadrat p0 → p1 → p2, tebal w0 di pangkal ke w2 di ujung,
 * kedua ujung bulat. Dihitung sekali saat modul dimuat. */
type Pt = [number, number];
function limb(p0: Pt, p1: Pt, p2: Pt, w0: number, w2: number) {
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
// sedikit condong (skew), lengan melengkung seperti pisang & meruncing, kaki kacang pendek yang agak mengangkang,
// telinga oval miring ke luar, seluruh badan miring sedikit. Wajah TIDAK ikut condong.
export const BODY_PATH = softRect(38, 49, 128, 134, [48, 54, 42, 46]);
const ARM_WAVE = limb([54, 126], [31, 121], [24, 89], 28, 24);
// Close-up: tangan diangkat lebih tinggi supaya tapaknya melambai tepat di samping wajah
export const ARM_WAVE_CLOSE = limb([52, 128], [24, 120], [20, 78], 28, 25);
export const ARM_REST = limb([150, 128], [171, 134], [170, 158], 27, 23);
export const LEG_FRONT = limb([86, 172], [82, 183], [76, 192], 26, 23);
export const LEG_BACK = limb([120, 172], [124, 183], [130, 192], 26, 23);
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
// Pose profil: lengan kanan memegang kuas ke arah kanvas (di dalam grup arm), lengan kiri melengkung memegang palet
// cat di depan perut kiri (digambar setelah perut, statis terhadap badan)
const ARM_BRUSH = limb([150, 128], [172, 140], [183, 136], 27, 23);
const ARM_PALETTE = limb([52, 128], [34, 148], [54, 162], 27, 23);

export type MahaPose = "wave" | "folder" | "exam" | "podium" | "flame" | "profile";
export type MahaCrop = "full" | "closeup" | "band";

/** full = seluruh badan; closeup = kepala sampai dada (Dashboard); band = kepala sampai perut (pita halaman lain). */
export const VIEW: Record<MahaPose, Partial<Record<MahaCrop, string>>> = {
  wave: { full: "0 0 200 220", closeup: "0 12 196 158" },
  folder: { full: "0 0 200 220", band: "16 8 174 182" },
  exam: { full: "-30 0 230 220", band: "-28 2 220 188" },
  podium: { full: "16 0 174 236", band: "20 8 168 202" },
  flame: { full: "-16 0 216 220", band: "-14 14 204 180" },
  // profil lebih lebar ke kanan karena ada easel di samping badan
  profile: { full: "-4 0 252 220", band: "-6 6 256 188" },
};

/** Titik putar & sudut awal "tangan" saat adegan masuk rig (`pop`), per pose selain wave. */
export const ARM_SETUP: Record<Exclude<MahaPose, "wave">, { armPivot: { x: number; y: number }; armFrom: number }> = {
  folder: { armPivot: { x: 104, y: 178 }, armFrom: 8 },
  exam: { armPivot: { x: 54, y: 124 }, armFrom: -72 },
  podium: { armPivot: { x: 104, y: 150 }, armFrom: 7 },
  flame: { armPivot: { x: 54, y: 128 }, armFrom: -58 },
  // kuas berputar di bahu kanan Maha; armFrom 42° = kuas tergantung ke bawah saat naik, lalu terangkat ke kanvas
  profile: { armPivot: { x: 150, y: 128 }, armFrom: 42 },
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
 * Easel kayu dengan kanvas potret diri (mini-Maha: badan softRect miring, telinga, mata putih besar ala aslinya,
 * perut krem, topi toga yang bentuknya sama persis dengan topi Maha) di sebelah kanan badan — "panggung" khas
 * halaman Profil, seperti balok podium di Leaderboard. Latar potret krem lembut; coretan cat merah di kanan adalah
 * tempat kuas Maha sedang bekerja. Digambar di dalam root (tidak ikut miring -4° badan) dan sebelum badan supaya
 * Maha & kuasnya berada di depan kanvas. Kertas kanvas diberi alas abu tipis.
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
      {/* latar potret: bidang krem lembut di dalam kanvas */}
      <rect x="162" y="68" width="76" height="70" rx="5" fill="var(--flat-cream)" />
      {/* coretan cat merah yang sedang dikus oleh Maha di sisi kanan latar */}
      <path d="M221 103c4-5 8 4 13-2" fill="none" stroke="var(--flat-red)" strokeWidth="4" strokeLinecap="round" />
      <path d="M218 114c4-2 7 3 12 0" fill="none" stroke="var(--flat-red)" strokeWidth="3" strokeLinecap="round" opacity=".55" />
      {/* potret diri mini-Maha di kanvas (digeser 4px ke kiri supaya gagang kuas tidak menutupi wajahnya) */}
      <g transform="translate(-4 0)">
        {/* telinga (di belakang badan) */}
        <circle cx="179" cy="89" r="6.5" fill="var(--maha-body)" />
        <circle cx="179" cy="89" r="3" fill="var(--maha-cream)" />
        <circle cx="212" cy="88" r="6" fill="var(--maha-shade)" />
        <circle cx="212" cy="88" r="2.8" fill="var(--maha-cream)" />
        {/* badan: softRect bersudut tak seragam + skewX(-6), sama seperti badan Maha asli */}
        <path d={softRect(173, 86, 46, 48, [17, 19, 15, 16])} transform="translate(196 110) skewX(-6) translate(-196 -110)" fill="var(--maha-body)" />
        {/* perut krem */}
        <ellipse cx="196" cy="128" rx="11.5" ry="6.5" fill="var(--maha-cream)" />
        {/* wajah: mata putih besar hampir bersentuhan + pupil lonjong condong ke tengah + kilau putih */}
        {[{ cx: 189.8, px: 191.6 }, { cx: 202.2, px: 200.4 }].map((e) => (
          <g key={e.cx}>
            <ellipse cx={e.cx} cy={107.6} rx="6.3" ry="6.9" fill="#fff" />
            <ellipse cx={e.px} cy={108.8} rx="2.6" ry="3.9" fill="var(--maha-ink)" />
            <circle cx={e.px - 1.9} cy={106.4} r="1.6" fill="#fff" />
          </g>
        ))}
        <path d="M192.6 116.4q3.4 3 6.8 0" fill="none" stroke="var(--maha-ink)" strokeWidth="1.6" strokeLinecap="round" />
        {/* topi toga: bentuknya sama persis dengan topi Maha, diperkecil (0,35×) & dipusatkan di puncak kepala
            (pusat topi 104,36 → 196,76: translate = 196 − 0,35·104, 76 − 0,35·36) */}
        <g transform="translate(159.6 63.4) scale(0.35)">
          <g transform="rotate(-8 104 36)">
            <path fill="var(--maha-cap-band)" d="M80 38h48v12c0 5-11 8-24 8s-24-3-24-8Z" />
            <path fill="var(--maha-cap)" d="M104 22 150 36 104 50 58 36Z" />
            <path fill="none" stroke="var(--flat-amber)" strokeWidth="4" strokeLinecap="round" d="M104 36 138 40" />
            <path fill="none" stroke="var(--flat-amber)" strokeWidth="4" strokeLinecap="round" d="M138 40v13" />
            <rect x="133" y="52" width="11" height="11" rx="3" fill="var(--flat-amber)" />
            <circle cx="104" cy="36" r="4.6" fill="var(--flat-amber)" />
          </g>
        </g>
      </g>
      {/* rak kanvas */}
      <rect x="150" y="140" width="104" height="10" rx="5" fill="var(--flat-amber)" />
    </g>
  );
}

/** Kuas cat di tapak tangan kanan: gagang kayu, ujung bulu merah yang menyentuh coretan di kanvas. */
function Brush() {
  return (
    <g>
      <path d="M176 141 220 109" fill="none" stroke="var(--flat-amber-deep)" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M217 112c2-2 6-2 9 1s2 7 0 9Z" fill="var(--flat-red)" />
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

/**
 * Isi gambar Maha (tanpa <svg>). Bagian ber-`data-rig` digerakkan MahaRig; `start` = transform awal adegan rig
 * (kosong = pose akhir, juga untuk versi statis).
 */
export function MahaFigure({ pose = "wave", crop = "full", start, staticWave }: { pose?: MahaPose; crop?: MahaCrop; start?: Partial<RigPose>; staticWave?: boolean }) {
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
      {pose === "profile" && (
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
      {/* easel berdiri tegak di belakang Maha (tidak ikut miring -4° badan) */}
      {pose === "profile" && <Easel />}
      <g transform="rotate(-4 102 200)">
        <g data-rig="body">
          {pose === "wave" && <Limb shape={ARM_REST} fill="var(--maha-shade)" />}
          {pose === "exam" && <Limb shape={ARM_HIP} fill="var(--maha-shade)" />}
          <Limb shape={LEG_BACK} fill="var(--maha-shade)" />
          <Limb shape={LEG_FRONT} fill="var(--maha-body)" />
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
          {podium ? null : pose === "folder" ? (
            <>
              {belly}
              {arm}
            </>
          ) : pose === "profile" ? (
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
                    <circle cx={e.px - 5.2} cy={EYE_Y - 6.2} r="4.4" fill="#fff" />
                  </g>
                </g>
                <path data-shut visibility="hidden" d={shutPath(e.cx)} fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
              </g>
            ))}
            <path d="M96 126q6 5.1 12 0" fill="none" stroke="var(--maha-ink)" strokeWidth="3.4" strokeLinecap="round" />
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
}: {
  pose?: MahaPose;
  crop?: MahaCrop;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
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
      <MahaFigure pose={pose} crop={crop} staticWave />
    </svg>
  );
}
