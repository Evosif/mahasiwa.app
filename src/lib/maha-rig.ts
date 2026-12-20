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
 * Adegan masuk Profil (pose `profile`, detik, berpose untuk foto profil di depan kamera tripod):
 *   0,12  naik dari tepi bawah pita dengan badan sedikit miring, tapak kiri (di pinggang) ikut terayun dari bawah
 *   0,55  badan tegak, lalu menoleh ke kamera di kanan (mata melirik kanan, badan sedikit miring ke kamera)
 *   0,95  jepretan pertama: Maha berkedip (0,96) + tiga kilau kecil (`spark1..3`) muncul-hilang bergantian di sekitar
 *         kamera (0,95 / 1,05 / 1,15, masing-masing padam 0,2 dtk kemudian), sparkling kecil, bukan kilat besar
 *   1,38  badan miring sedikit ke sisi lain, tetap melihat kamera
 *   1,60  jepretan kedua: kedip (1,61) + tiga kilau kecil lain (`spark4..6`) di posisi berbeda (1,60 / 1,70 / 1,80)
 *   2,20  menatap depan lagi, 2,42 kedip kecil, 2,80 diam-hidup
 *
 * Adegan Lukis (pose `painting`, cadangan yang disimpan, easel + lukisan abstrak):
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
/**
 * Angka transform ditulis 4 desimal. Dulu 2 desimal: napas idle hanya ±0,008 skala, jadi skalanya cuma melompat
 * 0,99 → 1,00 → 1,01 (badan naik-turun ±1 px per lompatan) dan terlihat patah-patah. 4 desimal = mulus tiap frame.
 */
const r2 = (n: number) => (Math.round(n * 10000) / 10000).toString();

/** Bagian kilau kecil (sparkle) kamera, 3 untuk jepretan pertama, 3 untuk jepretan kedua. */
export const SPARK_PARTS = ["spark1", "spark2", "spark3", "spark4", "spark5", "spark6"] as const;
export type SparkPart = (typeof SPARK_PARTS)[number];
/** Bagian yang digerakkan (atribut `data-rig` di SVG). */
export type RigPart =
  | "root" | "body" | "face" | "pupil" | "eyeL" | "eyeR"
  | "arm" | "earL" | "earR" | "cap" | "tassel"
  | SparkPart;
export type RigPose = Record<RigPart, string> & {
  /** mata tertutup penuh: bola mata disembunyikan & garis "∪" ditampilkan */
  shut: boolean;
  /** tiap kilau kecil tampil (`true`) atau tersembunyi (`false`), elemen `[data-spark]` di SVG */
  sparks: boolean[];
  /** bukaan mulut senyum "gemoy" (hanya digambar bila `smile="happy"`): 0 = senyum garis, 1 = terbuka; pegas boleh
   * sedikit melewati 1 (mulut "mekar" lalu mengendap) */
  mouth: number;
  /** mata senang "> <" (adegan `wake` saat bersorak): bola mata disembunyikan, garis `[data-joy]` ditampilkan */
  joy?: boolean;
  /** adegan `wake`: morph lengan sorak 0 (santai) … 1 ("\\ /"), dipakai `cheerArm` di MahaFlat */
  cheer?: number;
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
/** Pergeseran pupil di gambar = pergeseran rig × skala ini (lirikan & ikut kursor ±3,4 → ±1,9; tegak ±1,8 → ±1,1). Pupil condong ke tengah, jadi ke arah dalam ruangnya paling sempit. */
export const PUPIL_SCALE_X = 0.55;
export const PUPIL_SCALE_Y = 0.6;
/** Posisi enam kilau kecil (sparkle) di sekitar kamera, koordinat maskot; sama dengan `CameraStage` di MahaFlat. */
export const SPARKS = [
  { x: 244, y: 50 },
  { x: 250, y: 74 },
  { x: 232, y: 40 },
  { x: 247, y: 44 },
  { x: 240, y: 78 },
  { x: 228, y: 36 },
] as const;

const IDLE_AT = { hello: 4.2, pop: 1.25, profile: 2.8, painting: 2.7, book: 2.4, peek: 2.4, wake: 3.9 } as const;

/**
 * Adegan & tangan yang digerakkan, per pose:
 * - `hello` (Dashboard, pose `wave`): adegan panjang di atas; tangan = lengan menyapa yang berputar di bahu.
 * - `pop` (pita halaman lain, pose `folder` / `exam` / `podium` / `flame`): naik dari tepi bawah pita dengan
 *   sedikit squash, "tangan" (lengan + benda yang dipegang) bergerak ke tempatnya dari sudut `armFrom`, kedip
 *   sekali, lalu diam-hidup.
 * - `profile` (halaman Profil, pose `profile`): naik seperti `pop` (tapak kiri masuk ke pinggang), menoleh ke
 *   kamera tripod, dua jepretan dengan kilau kecil `spark1..6` yang muncul-hilang + kedip, miring sedikit ke sisi
 *   lain di antara jepretan, lalu kembali menatap depan dan diam-hidup.
 * - `painting` (cadangan yang disimpan, pose `painting`): naik seperti `pop`, menoleh ke kanvas easel, mengecat
 *   beberapa goresan dengan kuas (lengan kanan berayun kecil), lalu kembali menatap depan dan diam-hidup.
 * - `book` (hero landing page, pose `wave`): Maha muncul dari dalam buku yang terbuka (naik dari bawah tepi halaman
 *   buku seperti `pop`), lengan menyapa terangkat dari balik perut, melambai dua kali, kedip, lalu diam-hidup.
 */
export type RigScene = keyof typeof IDLE_AT;
export type RigSetup = { scene: RigScene; armPivot: { x: number; y: number }; armFrom: number };
export const HELLO_SETUP: RigSetup = { scene: "hello", armPivot: SHOULDER, armFrom: ARM_HANG };
/** Hero landing page: pose `wave`, lengan mulai menggantung di balik perut (sama seperti `hello`). */
export const BOOK_SETUP: RigSetup = { scene: "book", armPivot: SHOULDER, armFrom: ARM_HANG };
/** Jarak turun awal adegan `wake` (sambutan Kenalan: wajah raksasa sedikit lebih rendah, mata terpejam). */
const WAKE_LOW = 30;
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
    root: setup.scene === "wake" ? rootT(WAKE_LOW, 1) : entry ? rootT(POP_HIDDEN, 1) : rootT(stages(startScale).hidden, startScale),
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
    spark1: "",
    spark2: "",
    spark3: "",
    spark4: "",
    spark5: "",
    spark6: "",
    shut: false,
    sparks: SPARK_PARTS.map(() => false),
    mouth: setup.scene === "hello" || setup.scene === "wake" ? 0 : 1,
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
  const st = setup.scene === "wake" ? { hidden: WAKE_LOW, cap: 0, eyes: 0 } : entry ? { hidden: POP_HIDDEN, cap: 0, eyes: 0 } : stages(startScale);
  // adegan `wake`: mata dipaksa terpejam sampai detik ini, lalu membuka (sisa kurva kedip)
  const sleepUntil = setup.scene === "wake" ? 0.75 : -1;
  // adegan `wake`: mata "> <" selama sorakan "yahuuu"
  const joy = setup.scene === "wake" ? { from: 2.15, to: 3.05 } : { from: -1, to: -1 };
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
    spark1: spring(0, 420, 0.7),
    spark2: spring(0, 420, 0.7),
    spark3: spring(0, 420, 0.7),
    spark4: spring(0, 420, 0.7),
    spark5: spring(0, 420, 0.7),
    spark6: spring(0, 420, 0.7),
    // senyum: di adegan `hello` mulai dari garis, lalu "mekar" bersama kedipan ganda (pegas agak longgar: sedikit
    // melewati bukaan penuh lalu mengendap, seperti per Live2D, bukan pudar)
    mouth: spring(setup.scene === "hello" || setup.scene === "wake" ? 0 : 1, 170, 0.5),
    // lengan sorak (adegan `wake`): 0 santai → 1 terangkat; sedikit melewati 1 lalu mengendap
    cheer: spring(0, 200, 0.62),
  };
  const blinks: number[] = [];
  let t = 0;
  let nextBlink = idleAt + 1.3;
  let nextGlance = idleAt + 2.8;
  let glanceBack = Infinity;
  // mata mengikuti penunjuk (kursor) lewat `lookAt`; selama mengikuti, lirikan acak saat idle dimatikan
  let following = false;

  // [waktu, aksi], adegan `pop`: naik (badan sedikit miring lalu tegak), tangan ke tempatnya, kedip sekali
  const popCues: [number, () => void][] = [
    [0.12, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
    [0.38, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.72 }); }],
    [0.5, () => { s.body.to = 0; }],
    [0.95, () => { blinks.push(0.95); }],
  ];

  // [waktu, aksi], adegan Profil: naik, berpose menghadap kamera tripod, dua jepretan (kilau kecil muncul-hilang +
  // kedip), lalu tenang. Tiap kilau menyala ~0,2 dtk lalu padam (target 0), jadi terlihat sparkling kecil.
  const profileCues: [number, () => void][] = [
    [0.12, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
    [0.38, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.72 }); }],
    [0.55, () => { s.body.to = 0; }],
    [0.75, () => { s.lookX.to = 2.6; s.lookY.to = -0.4; s.body.to = 1.4; }],
    // jepretan 1: spark1..3 muncul bergiliran di sekitar kamera
    [0.95, () => { s.spark1.to = 1; blinks.push(0.96); }],
    [1.05, () => { s.spark2.to = 1; }],
    [1.15, () => { s.spark1.to = 0; s.spark3.to = 1; }],
    [1.25, () => { s.spark2.to = 0; }],
    [1.35, () => { s.spark3.to = 0; }],
    [1.38, () => { s.body.to = -1.5; s.lookX.to = 1.8; }],
    // jepretan 2: spark4..6 di posisi berbeda
    [1.6, () => { s.spark4.to = 1; blinks.push(1.61); }],
    [1.7, () => { s.spark5.to = 1; }],
    [1.8, () => { s.spark4.to = 0; s.spark6.to = 1; }],
    [1.9, () => { s.spark5.to = 0; }],
    [2.0, () => { s.spark6.to = 0; }],
    [2.2, () => { s.lookX.to = 0; s.lookY.to = 0; s.body.to = 0; }],
    [2.42, () => { blinks.push(2.42); }],
  ];

  // [waktu, aksi], adegan Lukis (cadangan): naik, menoleh ke kanvas easel & mengecat tiga goresan, lalu menatap depan
  const paintingCues: [number, () => void][] = [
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

  // [waktu, aksi], hero landing: naik dari dalam buku (sedikit miring lalu tegak), lengan terangkat, melambai dua
  // kali, kedip. Pegas teredam seperti adegan lain (pemilik: "terlalu fluid" = pantulan berlebihan).
  const bookCues: [number, () => void][] = [
    [0.15, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.72 }); s.body.to = -3; }],
    [0.42, () => { Object.assign(s.arm, { to: 0, k: 150, z: 0.74 }); }],
    [0.6, () => { s.body.to = 0; }],
    [0.95, () => { Object.assign(s.arm, { to: -24, k: 260, z: 0.72 }); }],
    [1.15, () => { s.arm.to = 8; }],
    [1.35, () => { s.arm.to = -22; }],
    [1.55, () => { s.arm.to = 6; }],
    [1.75, () => { s.arm.to = 0; }],
    [1.9, () => { blinks.push(1.9); }],
  ];

  // [waktu, aksi], poster pertanyaan Kenalan (`peek`), dipikir sebagai key animation seperti menyapa Dashboard:
  // 1) topi & telinga mengintip dari tepi poster, kepala miring kiri-kanan; 2) naik sampai mata terlihat, melirik ke
  // judul pertanyaan di kirinya; 3) kedip dua kali ("ha? hm?", membaca); 4) menunduk melihat pilihan jawaban; idle.
  const peekCues: [number, () => void][] = [
    [0.1, () => { Object.assign(s.rootY, { to: 64, k: 150, z: 0.75 }); s.body.to = -4; }],
    [0.45, () => { s.body.to = 3.5; }],
    [0.75, () => { Object.assign(s.rootY, { to: 0, k: 150, z: 0.74 }); s.body.to = 0; }],
    [1.05, () => { s.lookX.to = -3.2; s.lookY.to = -1.3; }],
    [1.3, () => { blinks.push(1.3, 1.56); }],
    [1.85, () => { s.lookX.to = -1.2; s.lookY.to = 1.6; }],
    [2.35, () => { s.lookX.to = 0; s.lookY.to = 0.4; }],
  ];

  // [waktu, aksi], sambutan Kenalan (`wake`), key animation: 1) naik pelan, mata terpejam, mulut garis, tangan santai;
  // 2) mata membuka; 3) melirik kiri "ha?" lalu kanan "ho?"; 4) "yahuuu": kedua tangan terangkat "\ /", mata "> <",
  // senyum mekar terbuka (rig mulut seperti menyapa), lompat kecil; 5) tangan turun, mata normal, senyum tetap; idle.
  const wakeCues: [number, () => void][] = [
    [0.1, () => { Object.assign(s.rootY, { to: 0, k: 70, z: 0.9 }); s.body.to = -2; }],
    [0.64, () => { blinks.push(0.64); s.body.to = 0; }],
    [1.0, () => { s.lookX.to = -3.2; s.lookY.to = 0.3; s.body.to = 1.5; }],
    [1.45, () => { s.lookX.to = 3.2; s.body.to = -1.5; }],
    [1.9, () => { s.lookX.to = 0; s.lookY.to = 0; s.body.to = 0; }],
    [2.1, () => { s.cheer.to = 1; s.mouth.to = 1; s.rootY.v -= 150; }],
    [3.1, () => { Object.assign(s.cheer, { to: 0, k: 110, z: 0.82 }); blinks.push(3.15); }],
  ];

  // [waktu, aksi], urutan adegan masuk Dashboard
  const helloCues: [number, () => void][] = [
    [0.1, () => { s.rootY.to = st.cap; }],
    [0.5, () => { s.body.to = -4; }],
    [0.8, () => { s.body.to = 3; }],
    [1.05, () => { s.body.to = 0; }],
    [1.1, () => { Object.assign(s.rootY, { to: st.eyes, k: 150, z: 0.78 }); }],
    [1.45, () => { s.lookX.to = -3.4; s.lookY.to = 0.6; }],
    [1.8, () => { s.lookX.to = 3.4; }],
    [2.1, () => { s.lookX.to = 0; s.lookY.to = 0; }],
    [2.2, () => { s.mouth.to = 1; }],
    [2.25, () => { blinks.push(2.25, 2.52); }],
    [2.8, () => { Object.assign(s.rootY, { to: 0, k: 190, z: 0.74 }); s.scale.to = 1; }],
    [2.85, () => { s.arm.to = 0; }],
    [3.3, () => { Object.assign(s.arm, { to: -24, k: 260, z: 0.72 }); }],
    [3.5, () => { s.arm.to = 8; }],
    [3.7, () => { s.arm.to = -24; }],
    [3.9, () => { s.arm.to = 8; }],
    [4.1, () => { s.arm.to = 0; }],
  ];
  const cues =
    setup.scene === "hello"
      ? helloCues
      : setup.scene === "profile"
        ? profileCues
        : setup.scene === "painting"
          ? paintingCues
          : setup.scene === "book"
            ? bookCues
            : setup.scene === "peek"
              ? peekCues
              : setup.scene === "wake"
                ? wakeCues
                : popCues;
  let ci = 0;
  // aksi berjadwal dari reaksi (`react`), diproses bersama cue adegan
  const queued: [number, () => void][] = [];

  function idle() {
    const it = t - idleAt;
    s.body.to = 0.6 * Math.sin((2 * Math.PI * it) / 6.5);
    if (t >= nextBlink) {
      blinks.push(t);
      if (random() < 0.2) blinks.push(t + 0.27);
      nextBlink = t + 2.8 + random() * 3.2;
    }
    if (following) {
      nextGlance = t + 2.5;
      glanceBack = Infinity;
    } else if (t >= nextGlance) {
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
        for (let q = queued.length - 1; q >= 0; q--) {
          if (queued[q][0] <= t) {
            const run = queued[q][1];
            queued.splice(q, 1);
            run();
          }
        }
        if (t >= idleAt) idle();
        stepOnce(h);
      }
    },
    get time() {
      return t;
    },
    /**
     * Mata menatap ke arah (x, y), masing-masing −1 … 1 (kiri/atas … kanan/bawah), mis. dari posisi kursor relatif
     * terhadap wajah. `null` = berhenti mengikuti (kembali ke lirikan acak saat idle). Hanya berlaku setelah adegan
     * masuk selesai, supaya tidak mengganggu lirikan yang sudah diatur adegan.
     */
    lookAt(x: number | null, y = 0) {
      if (x === null) {
        if (following) {
          following = false;
          s.lookX.to = 0;
          s.lookY.to = 0;
        }
        return;
      }
      if (t < idleAt) return;
      following = true;
      s.lookX.to = clamp(x, -1, 1) * 3.4;
      s.lookY.to = clamp(y, -1, 1) * 1.8;
    },
    /**
     * Reaksi kecil saat sesuatu berganti (mis. pertanyaan Kenalan berikutnya): kepala mengangguk sedikit (dorongan ke
     * bawah yang dikembalikan pegas, ikut squash tipis), badan miring sesaat, lalu kedip. Diabaikan selama adegan masuk.
     */
    /**
     * Reaksi Kenalan (diabaikan selama adegan masuk):
     * - `pick` = jawaban dipilih: melirik ke pilihan di bawah, mengangguk kecil + kedip ("oke, dicatat").
     * - `next` / `back` = pindah pertanyaan: menunduk masuk ke balik tepi poster (warna poster berganti saat ia
     *   tersembunyi), lalu muncul lagi dan berkedip. Miringnya mengikuti arah pindah.
     */
    react(kind: "pick" | "next" | "back") {
      if (t < idleAt) return;
      if (kind === "pick") {
        s.lookX.to = -1;
        s.lookY.to = 1.7;
        glanceBack = t + 1.1;
        nextGlance = Math.max(nextGlance, t + 2.5);
        s.rootY.v += 110;
        blinks.push(t + 0.06);
        return;
      }
      Object.assign(s.rootY, { to: 52, k: 320, z: 0.82 });
      s.body.to = kind === "next" ? -3 : 3;
      queued.push([t + 0.24, () => { Object.assign(s.rootY, { to: 0, k: 170, z: 0.72 }); s.body.to = 0; }]);
      queued.push([t + 0.62, () => { blinks.push(t); }]);
    },
    nod() {
      if (t < idleAt) return;
      s.rootY.v += 140;
      s.body.v -= 30;
      blinks.push(t + 0.08);
    },
    pose(): RigPose {
      const joyful = t >= joy.from && t < joy.to;
      const b = t < sleepUntil || joyful ? 1 : blinks.reduce((m, at) => Math.max(m, blinkAt(t - at)), 0);
      const shut = b > 0.9 && !joyful;
      // bola mata memipih ke bawah & sedikit melebar; saat tertutup penuh disembunyikan (diganti garis "∪")
      const eye = (cx: number) => (b === 0 ? "" : `translate(${cx} ${BLINK_Y}) scale(${r2(1 + 0.06 * b)} ${shut || joyful ? 0 : r2(1 - 0.85 * b)}) translate(${-cx} ${-BLINK_Y})`);
      const breathe = t > idleAt ? 0.008 * Math.min(1, (t - idleAt) / 1.5) * Math.sin((2 * Math.PI * (t - idleAt)) / 3.6) : 0;
      const stretch = s.sq.x;
      const sy = 1 + stretch + breathe;
      const sx = 1 - stretch * 0.5 - breathe * 0.4;
      const earRel = (s.ear.x - s.body.x) * 1.2;
      const capRel = s.cap.x - s.body.x;
      const capDy = clamp((s.capY.x - s.rootY.x) * 0.05, -4, 4);
      const sparkVals = SPARK_PARTS.map((k) => s[k].x);
      const sparkT = (i: number) => {
        const v = sparkVals[i];
        if (v <= 0.06) return "";
        const { x, y } = SPARKS[i];
        return `translate(${x} ${y}) scale(${r2(Math.max(0.01, v))}) translate(${-x} ${-y})`;
      };
      return {
        root: rootT(s.rootY.x, s.scale.x),
        body: `translate(102 184) rotate(${r2(s.body.x)}) scale(${r2(sx)} ${r2(sy)}) translate(-102 -184)`,
        face: `translate(${r2(s.body.x * 0.3)} ${r2(-stretch * 3)})`,
        // pupil diskalakan supaya selalu menyisakan tepi putih yang jelas (maks. ±1,9 / ±1,1): pada ±3,4 tepi pupil
        // hampir menyentuh tepi bola mata dan kilau putihnya menyatu dengan putih mata ("keliatan potongannya")
        pupil: `translate(${r2(s.lookX.x * PUPIL_SCALE_X)} ${r2(s.lookY.x * PUPIL_SCALE_Y)})`,
        eyeL: eye(EYE_CX.eyeL),
        eyeR: eye(EYE_CX.eyeR),
        arm: `rotate(${r2(s.arm.x)} ${setup.armPivot.x} ${setup.armPivot.y})`,
        earL: `rotate(${r2(earRel - stretch * 25)} 62 76)`,
        earR: `rotate(${r2(earRel + stretch * 25)} 142 73)`,
        cap: `translate(0 ${r2(capDy)}) rotate(${r2(capRel)} 104 50)`,
        tassel: `rotate(${r2(s.tassel.x)} 140 40)`,
        // kilau kecil kamera: muncul (skala membesar dari 0) lalu menghilang; rest = kosong & tersembunyi
        spark1: sparkT(0),
        spark2: sparkT(1),
        spark3: sparkT(2),
        spark4: sparkT(3),
        spark5: sparkT(4),
        spark6: sparkT(5),
        shut,
        joy: joyful,
        cheer: Math.round(s.cheer.x * 10000) / 10000,
        sparks: sparkVals.map((v) => v > 0.06),
        mouth: Math.round(clamp(s.mouth.x, 0, 1.15) * 10000) / 10000,
      };
    },
  };
}
