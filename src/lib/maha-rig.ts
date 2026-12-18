/**
 * Mesin gerak maskot Maha ala rigging VTuber (2026-12-18). Murni (tanpa DOM) supaya bisa dites & dirender per frame.
 *
 * Setiap bagian tubuh punya "pegas" sendiri (posisi, kecepatan, target, kekakuan, redaman), jadi gerakan
 * lentur & saling menyusul (follow-through): telinga dan topi tertinggal sedikit dari kepala, rumbai topi berayun
 * seperti bandul, badan memanjang saat melesat lalu memipih saat mendarat (squash & stretch), wajah bergeser
 * sedikit saat kepala miring (paralaks), pupil ikut turun saat kelopak menutup.
 *
 * Adegan masuk Dashboard (detik):
 *   0,10  topi toga mengintip dari tepi bawah pita (skala besar), kepala menoleh kiri-kanan
 *   1,05  naik sampai mata terlihat, melirik kiri lalu kanan
 *   2,20  kedip ganda: kelopak menyapu turun-naik (bukan fade)
 *   2,75  melompat ke ukuran normal (squash & stretch) sambil tangan terangkat dari bawah lalu melambai 2×
 *   4,30  diam-hidup: napas, kepala bergoyang halus, sesekali kedip & melirik, rumbai berayun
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
export type RigPart = "root" | "body" | "face" | "pupil" | "lid" | "arm" | "earL" | "earR" | "cap" | "tassel";
export type RigPose = Record<RigPart, string>;

/** Titik jangkar skala (koordinat maskot): tengah-kanan bawah, supaya kepala membesar ke arah kiri-atas. */
const ANCHOR_X = 120;
const ANCHOR_Y = 170;
/** Lengan menyapa berputar di bahu; −147,4° = menggantung lurus ke bawah (tersembunyi di balik perut). */
export const SHOULDER = { x: 52, y: 128 } as const;
const ARM_HANG = -147.4;
/** Jarak kelopak menyapu turun (kelopak digambar di atas mata saat terbuka). */
export const LID_TRAVEL = 60;

const IDLE_AT = 4.3;

/** Posisi vertikal tiap tahap untuk skala awal S (mengikuti tinggi topi & mata di koordinat maskot). */
function stages(S: number) {
  const yAt = (y: number) => ANCHOR_Y + (y - ANCHOR_Y) * S;
  // tersembunyi: puncak topi di bawah tepi pita; topi: topi utuh terlihat; mata: mata utuh terlihat, mulut masih di tepi
  return { hidden: 182 - yAt(20), cap: 88 - yAt(20), eyes: 88 - yAt(100) };
}

const rootT = (y: number, s: number) => `translate(0 ${r2(y)}) translate(${ANCHOR_X} ${ANCHOR_Y}) scale(${r2(s)}) translate(${-ANCHOR_X} ${-ANCHOR_Y})`;

/** Pose awal (dirender server): tersembunyi di bawah tepi, skala besar, tangan menggantung. */
export function rigStartPose(startScale: number): RigPose {
  return {
    root: rootT(stages(startScale).hidden, startScale),
    body: "",
    face: "",
    pupil: "",
    lid: "",
    arm: `rotate(${ARM_HANG} ${SHOULDER.x} ${SHOULDER.y})`,
    earL: "",
    earR: "",
    cap: "",
    tassel: "",
  };
}

/** Kelopak saat kedip: tutup cepat (75 ms), tahan sebentar, buka sedikit lebih lambat. 0 = terbuka, 1 = tertutup. */
function lidAt(dt: number) {
  if (dt < 0 || dt > 0.245) return 0;
  if (dt < 0.075) return (dt / 0.075) ** 2;
  if (dt < 0.125) return 1;
  const u = (dt - 0.125) / 0.12;
  return 1 - (1 - (1 - u) ** 2);
}

export function createMahaRig({ startScale, random = Math.random }: { startScale: number; random?: () => number }) {
  const st = stages(startScale);
  const s = {
    rootY: spring(st.hidden, 110, 0.45),
    scale: spring(startScale, 170, 0.62),
    body: spring(0, 120, 0.5),
    sq: spring(0, 320, 0.5),
    lookX: spring(0, 200, 0.8),
    lookY: spring(0, 200, 0.8),
    arm: spring(ARM_HANG, 110, 0.42),
    ear: spring(0, 90, 0.28),
    cap: spring(0, 60, 0.32),
    capY: spring(st.hidden, 140, 0.42),
    tassel: spring(0, 45, 0.16),
  };
  const blinks: number[] = [];
  let t = 0;
  let nextBlink = IDLE_AT + 1.2;
  let nextGlance = IDLE_AT + 2.5;
  let glanceBack = Infinity;

  // [waktu, aksi] — urutan adegan masuk
  const cues: [number, () => void][] = [
    [0.1, () => { s.rootY.to = st.cap; }],
    [0.45, () => { s.body.to = -6; }],
    [0.75, () => { s.body.to = 5; }],
    [1.0, () => { s.body.to = 0; }],
    [1.05, () => { Object.assign(s.rootY, { to: st.eyes, k: 130, z: 0.55 }); }],
    [1.4, () => { s.lookX.to = -3.6; s.lookY.to = 0.6; }],
    [1.75, () => { s.lookX.to = 3.6; }],
    [2.05, () => { s.lookX.to = 0; s.lookY.to = 0; }],
    [2.2, () => { blinks.push(2.2, 2.47); }],
    [2.75, () => { Object.assign(s.rootY, { to: 0, k: 170, z: 0.5 }); s.scale.to = 1; }],
    [2.8, () => { Object.assign(s.arm, { to: 0, k: 120, z: 0.68 }); }],
    [3.3, () => { Object.assign(s.arm, { to: -24, k: 210, z: 0.45 }); }],
    [3.5, () => { s.arm.to = 8; }],
    [3.7, () => { s.arm.to = -24; }],
    [3.9, () => { s.arm.to = 8; }],
    [4.1, () => { s.arm.to = 0; }],
    [4.15, () => { blinks.push(4.15); }],
  ];
  let ci = 0;

  function idle() {
    const it = t - IDLE_AT;
    s.body.to = 1.5 * Math.sin((2 * Math.PI * it) / 6.2);
    s.arm.to = 2 * Math.sin((2 * Math.PI * it) / 3.1);
    if (t >= nextBlink) {
      blinks.push(t);
      if (random() < 0.25) blinks.push(t + 0.27);
      nextBlink = t + 2.6 + random() * 3;
    }
    if (t >= nextGlance) {
      s.lookX.to = (random() * 2 - 1) * 3.6;
      s.lookY.to = (random() * 2 - 1) * 1.8;
      glanceBack = t + 0.9 + random() * 0.6;
      nextGlance = t + 3.5 + random() * 3;
    }
    if (t >= glanceBack) {
      s.lookX.to = 0;
      s.lookY.to = 0;
      glanceBack = Infinity;
    }
    while (blinks.length && t - blinks[0] > 1) blinks.shift();
  }

  function stepOnce(h: number) {
    // target yang mengikuti bagian lain (follow-through)
    s.sq.to = clamp(-s.rootY.v * 0.0005 - s.scale.v * 0.05, -0.09, 0.13);
    s.ear.to = s.body.x;
    s.cap.to = s.body.x;
    s.capY.to = s.rootY.x;
    s.tassel.to = clamp(-(s.cap.x - s.body.x) * 2.5 + s.rootY.v * 0.035, -38, 38);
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
        if (t >= IDLE_AT) idle();
        stepOnce(h);
      }
    },
    get time() {
      return t;
    },
    pose(): RigPose {
      const lid = blinks.reduce((m, b) => Math.max(m, lidAt(t - b)), 0);
      const breathe = t > IDLE_AT ? 0.013 * Math.min(1, (t - IDLE_AT) / 1.5) * Math.sin((2 * Math.PI * (t - IDLE_AT)) / 3.4) : 0;
      const stretch = s.sq.x;
      const sy = 1 + stretch + breathe;
      const sx = 1 - stretch * 0.55 - breathe * 0.4;
      const earRel = (s.ear.x - s.body.x) * 2.2;
      const capRel = (s.cap.x - s.body.x) * 1.8;
      const capDy = clamp((s.capY.x - s.rootY.x) * 0.1, -9, 9);
      return {
        root: rootT(s.rootY.x, s.scale.x),
        body: `translate(102 184) rotate(${r2(s.body.x)}) scale(${r2(sx)} ${r2(sy)}) translate(-102 -184)`,
        face: `translate(${r2(s.body.x * 0.5)} ${r2(-stretch * 6)})`,
        pupil: `translate(${r2(s.lookX.x)} ${r2(s.lookY.x + lid * 2.5)})`,
        lid: `translate(0 ${r2(lid * LID_TRAVEL)})`,
        arm: `rotate(${r2(s.arm.x)} ${SHOULDER.x} ${SHOULDER.y})`,
        earL: `rotate(${r2(earRel - stretch * 50)} 62 76)`,
        earR: `rotate(${r2(earRel + stretch * 50)} 142 73)`,
        cap: `translate(0 ${r2(capDy)}) rotate(${r2(capRel)} 104 50)`,
        tassel: `rotate(${r2(s.tassel.x)} 140 40)`,
      };
    },
  };
}
