/**
 * Mesin gerak maskot Maha ala rigging VTuber (2026-12-18). Murni (tanpa DOM) supaya bisa dites & dirender per frame.
 *
 * Setiap bagian tubuh punya "pegas" sendiri (posisi, kecepatan, target, kekakuan, redaman), jadi gerakan
 * lentur & saling menyusul (follow-through): telinga dan topi tertinggal sedikit dari kepala, rumbai topi berayun
 * seperti bandul, badan memanjang saat melesat lalu memipih saat mendarat (squash & stretch), wajah bergeser
 * sedikit saat kepala miring (paralaks). Semua dibuat cukup teredam (tidak terlalu cair).
 *
 * Adegan masuk Dashboard (detik):
 *   0,10  topi toga mengintip dari tepi bawah pita (skala besar), kepala menoleh kiri-kanan
 *   1,05  naik sampai mata terlihat, melirik kiri lalu kanan
 *   2,25  kedip ganda: bola mata memipih ke bawah → garis "∪" saat tertutup → membuka lagi (bukan fade/tutup geser)
 *   2,80  melompat ke ukuran normal (squash & stretch tipis) sambil tangan terangkat dari bawah lalu melambai 2×
 *   4,20  diam-hidup: napas & goyang kepala sangat halus, sesekali kedip & melirik
 *
 * Adegan masuk Profil (pose `profile`, detik):
 *   0,12  naik dari tepi bawah pita dengan badan sedikit miring, kuas cat (lengan kanan) ikut terangkat dari sudut awal
 *   0,55  badan tegak, lalu menoleh ke kanvas easel di kanan (mata melirik kanan, badan sedikit miring ke kanvas)
 *   0,95  kedip sekali
 *   1,15  mulai mengecat: kuas mengayun ke atas (-9°), ke bawah (6°), ke atas (-8°), lalu kembali ke posisi semula
 *   2,15  menatap depan lagi, 2,35 kedip kedua
 *   2,70  diam-hidup seperti adegan lain
 *
 * Bentuk "diam" (semua transform kosong) = pose akhir, jadi saklar "Kurangi animasi" cukup menghapus transform.
 */

type Spring = { x: number; v: number; to: number; k: number; z: number };
const spring = (x: number, k: number, z: number): Spring => ({ x, v: 0, to: x, k, z });
function tick(s: Spring, h: number) {
  const c = 2 * Math.sqrt(s.k) * s.z;
  s.v += (-s.k * (s.x - s.to) - c * s.v) * h;
  s.x += s.v * h;
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const r2 = (n: number) => (Math.round(n * 100) / 100).toString();

/** Bagian yang digerakkan (atribut `data-rig` di SVG). */
export type RigPart = "root" | "body" | "face" | "pupil" | "eyeL" | "eyeR" | "arm" | "earL" | "earR" | "cap" | "tassel";
export type RigPose = Record<RigPart, string> & {
  /** mata tertutup penuh: bola mata disembunyikan & garis "∪" ditampilkan */
  shut: boolean;
};

/** Titik jangkar skala (koordinat maskot): tengah-kanan bawah, supaya kepala membesar ke arah kiri-atas. */
const ANCHOR_X = 120;
const ANCHOR_Y = 170;
/** Lengan menyapa berputar di bahu; −147,4° = menggantung lurus ke bawah (tersembunyi di balik perut). */
export const SHOULDER = { x: 52, y: 128 } as const;
const ARM_HANG = -147.4;
/** Pusat mata (sama dengan EYES di MahaFlat) & titik memipih saat kedip (sedikit di bawah pusat = kelopak atas turun). */
const EYE_CX = { eyeL: 84, eyeR: 120 } as const;
export const BLINK_Y = 109;

const IDLE_AT = { hello: 4.2, pop: 1.25, profile: 2.7 } as const;

/**
 * Adegan & tangan yang digerakkan, per pose:
 * - `hello` (Dashboard, pose `wave`): adegan panjang di atas; tangan = lengan menyapa yang berputar di bahu.
 * - `pop` (pita halaman lain, pose `folder` / `exam` / `podium` / `flame`): naik dari tepi bawah pita dengan
 *   sedikit squash, "tangan" (lengan + benda yang dipegang) bergerak ke tempatnya dari sudut `armFrom`, kedip
 *   sekali, lalu diam-hidup.
 * - `profile` (halaman Profil, pose `profile`): naik seperti `pop`, menoleh ke kanvas easel, mengecat beberapa
 *   goresan dengan kuas (lengan kanan berayun kecil), lalu kembali menatap depan dan diam-hidup.
 */
export type RigScene = keyof typeof IDLE_AT;
export type RigSetup = { scene: RigScene; armPivot: { x: number; y: number }; armFrom: number };
export const HELLO_SETUP: RigSetup = { scene: "hello", armPivot: SHOULDER, armFrom: ARM_HANG };
/** Jarak turun awal adegan `pop` (di bawah tepi pita). */
const POP_HIDDEN = 150;

/** Posisi vertikal tiap tahap untuk skala awal S (mengikuti tinggi topi & mata di koordinat maskot). */
function stages(S: number) {
  const yAt = (y: number) => ANCHOR_Y + (y - ANCHOR_Y) * S;
  // tersembunyi: puncak topi di bawah tepi pita; topi: topi utuh terlihat; mata: mata utuh terlihat
  return { hidden: 182 - yAt(20), cap: 88 - yAt(20), eyes: 88 - yAt(100) };
}

const rootT = (y: number, s: number) => `translate(0 ${r2(y)}) translate(${ANCHOR_X} ${ANCHOR_Y}) scale(${r2(s)}) translate(${-ANCHOR_X} ${-ANCHOR_Y})`;

/** Pose awal (dirender server): tersembunyi di bawah tepi pita, tangan di posisi awal, mata terbuka. */
export function rigStartPose(startScale: number, setup: RigSetup = HELLO_SETUP): RigPose {
  const entry = setup.scene !== "hello";
  return {
    root: entry ? rootT(POP_HIDDEN, 1) : rootT(stages(startScale).hidden, startScale),
    body: "",
    face: "",
    pupil: "",
    eyeL: "",
    eyeR: "",
    arm: `rotate(${setup.armFrom} ${setup.armPivot.x} ${setup.armPivot.y})`,
    earL: "",
    earR: "",
    cap: "",
    tassel: "",
    shut: false,
  };
}

/** Tingkat tertutup saat kedip (0 terbuka … 1 tertutup): menutup cepat 60 ms, tertutup 50 ms, membuka 100 ms. */
function blinkAt(dt: number) {
  if (dt < 0 || dt > 0.21) return 0;
  if (dt < 0.06) return (dt / 0.06) ** 2;
  if (dt < 0.11) return 1;
  const u = (dt - 0.11) / 0.1;
  return (1 - u) ** 2;
}

/**
 * Gerak sengaja tidak terlalu "cair" (pemilik: "terlalu fluid"): pegas cukup teredam (sedikit pantulan),
 * follow-through telinga/topi/rumbai kecil, squash & stretch tipis, gerak diam sangat halus.
 */
export function createMahaRig({
  startScale,
  random = Math.random,
  setup = HELLO_SETUP,
}: {
  startScale: number;
  random?: () => number;
  setup?: RigSetup;
}) {
  const entry = setup.scene !== "hello";
  const idleAt = IDLE_AT[setup.scene];
  const st = entry ? { hidden: POP_HIDDEN, cap: 0, eyes: 0 } : stages(startScale);
  const s = {
    rootY: spring(st.hidden, 140, 0.7),
    scale: spring(entry ? 1 : startScale, 200, 0.82),
    body: spring(0, 160, 0.78),
    sq: spring(0, 360, 0.75),
    lookX: spring(0, 260, 0.9),
    lookY: spring(0, 260, 0.9),
    arm: spring(setup.armFrom, 130, 0.75),
    ear: spring(0, 170, 0.62),
    cap: spring(0, 140, 0.62),
    capY: spring(st.hidden, 200, 0.7),
    tassel: spring(0, 90, 0.38),
  };
  const blinks: number[] = [];
  let t = 0;
  let nextBlink = idleAt + 1.3;
  let nextGlance = idleAt + 2.8;
  let glanceBack = Infinity;

  // [waktu, aksi] — adegan `pop`: naik (badan sedikit miring lalu tegak), tangan ke tempatnya, kedip sekali
  const popCues: [number, () => void][] = [
    [0.12, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
    [0.38, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.72 }); }],
    [0.5, () => { s.body.to = 0; }],
    [0.95, () => { blinks.push(0.95); }],
  ];

  // [waktu, aksi] — adegan Profil: naik, menoleh ke kanvas easel & mengecat tiga goresan, lalu menatap depan
  const profileCues: [number, () => void][] = [
    [0.12, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
    [0.38, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.72 }); }],
    [0.55, () => { s.body.to = 0; }],
    [0.75, () => { s.lookX.to = 2.6; s.lookY.to = -0.6; s.body.to = 1.6; }],
    [0.95, () => { blinks.push(0.95); }],
    [1.15, () => { Object.assign(s.arm, { to: -9, k: 220, z: 0.72 }); }],
    [1.4, () => { s.arm.to = 6; }],
    [1.65, () => { s.arm.to = -8; }],
    [1.9, () => { s.arm.to = 0; }],
    [2.15, () => { s.lookX.to = 0; s.lookY.to = 0; s.body.to = 0; }],
    [2.35, () => { blinks.push(2.35); }],
  ];

  // [waktu, aksi] — urutan adegan masuk Dashboard
  const helloCues: [number, () => void][] = [
    [0.1, () => { s.rootY.to = st.cap; }],
    [0.5, () => { s.body.to = -4; }],
    [0.8, () => { s.body.to = 3; }],
    [1.05, () => { s.body.to = 0; }],
    [1.1, () => { Object.assign(s.rootY, { to: st.eyes, k: 150, z: 0.78 }); }],
    [1.45, () => { s.lookX.to = -3.4; s.lookY.to = 0.6; }],
    [1.8, () => { s.lookX.to = 3.4; }],
    [2.1, () => { s.lookX.to = 0; s.lookY.to = 0; }],
    [2.25, () => { blinks.push(2.25, 2.52); }],
    [2.8, () => { Object.assign(s.rootY, { to: 0, k: 190, z: 0.74 }); s.scale.to = 1; }],
    [2.85, () => { s.arm.to = 0; }],
    [3.3, () => { Object.assign(s.arm, { to: -24, k: 260, z: 0.72 }); }],
    [3.5, () => { s.arm.to = 8; }],
    [3.7, () => { s.arm.to = -24; }],
    [3.9, () => { s.arm.to = 8; }],
    [4.1, () => { s.arm.to = 0; }],
  ];
  const cues = setup.scene === "hello" ? helloCues : setup.scene === "profile" ? profileCues : popCues;
  let ci = 0;

  function idle() {
    const it = t - idleAt;
    s.body.to = 0.6 * Math.sin((2 * Math.PI * it) / 6.5);
    if (t >= nextBlink) {
      blinks.push(t);
      if (random() < 0.2) blinks.push(t + 0.27);
      nextBlink = t + 2.8 + random() * 3.2;
    }
    if (t >= nextGlance) {
      s.lookX.to = (random() * 2 - 1) * 3.2;
      s.lookY.to = (random() * 2 - 1) * 1.5;
      glanceBack = t + 1 + random() * 0.6;
      nextGlance = t + 4 + random() * 3;
    }
    if (t >= glanceBack) {
      s.lookX.to = 0;
      s.lookY.to = 0;
      glanceBack = Infinity;
    }
    while (blinks.length && t - blinks[0] > 1) blinks.shift();
  }

  function stepOnce(h: number) {
    // target yang mengikuti bagian lain (follow-through, sengaja kecil)
    s.sq.to = clamp(-s.rootY.v * 0.0003 - s.scale.v * 0.03, -0.05, 0.07);
    s.ear.to = s.body.x;
    s.cap.to = s.body.x;
    s.capY.to = s.rootY.x;
    s.tassel.to = clamp(-(s.cap.x - s.body.x) * 1.5 + s.rootY.v * 0.015, -16, 16);
    for (const k in s) tick(s[k as keyof typeof s], h);
  }

  return {
    /** Maju `dt` detik (dipotong per 1/240 dtk agar pegas stabil). */
    step(dt: number) {
      const n = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        t += h;
        while (ci < cues.length && cues[ci][0] <= t) cues[ci++][1]();
        if (t >= idleAt) idle();
        stepOnce(h);
      }
    },
    get time() {
      return t;
    },
    pose(): RigPose {
      const b = blinks.reduce((m, at) => Math.max(m, blinkAt(t - at)), 0);
      const shut = b > 0.9;
      // bola mata memipih ke bawah & sedikit melebar; saat tertutup penuh disembunyikan (diganti garis "∪")
      const eye = (cx: number) => (b === 0 ? "" : `translate(${cx} ${BLINK_Y}) scale(${r2(1 + 0.06 * b)} ${shut ? 0 : r2(1 - 0.85 * b)}) translate(${-cx} ${-BLINK_Y})`);
      const breathe = t > idleAt ? 0.008 * Math.min(1, (t - idleAt) / 1.5) * Math.sin((2 * Math.PI * (t - idleAt)) / 3.6) : 0;
      const stretch = s.sq.x;
      const sy = 1 + stretch + breathe;
      const sx = 1 - stretch * 0.5 - breathe * 0.4;
      const earRel = (s.ear.x - s.body.x) * 1.2;
      const capRel = s.cap.x - s.body.x;
      const capDy = clamp((s.capY.x - s.rootY.x) * 0.05, -4, 4);
      return {
        root: rootT(s.rootY.x, s.scale.x),
        body: `translate(102 184) rotate(${r2(s.body.x)}) scale(${r2(sx)} ${r2(sy)}) translate(-102 -184)`,
        face: `translate(${r2(s.body.x * 0.3)} ${r2(-stretch * 3)})`,
        pupil: `translate(${r2(s.lookX.x)} ${r2(s.lookY.x)})`,
        eyeL: eye(EYE_CX.eyeL),
        eyeR: eye(EYE_CX.eyeR),
        arm: `rotate(${r2(s.arm.x)} ${setup.armPivot.x} ${setup.armPivot.y})`,
        earL: `rotate(${r2(earRel - stretch * 25)} 62 76)`,
        earR: `rotate(${r2(earRel + stretch * 25)} 142 73)`,
        cap: `translate(0 ${r2(capDy)}) rotate(${r2(capRel)} 104 50)`,
        tassel: `rotate(${r2(s.tassel.x)} 140 40)`,
        shut,
      };
    },
  };
}
