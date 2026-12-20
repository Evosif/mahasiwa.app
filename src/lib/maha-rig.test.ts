import { describe, expect, it } from "vitest";
import { BOOK_SETUP, createMahaRig, rigStartPose, type RigSetup } from "./maha-rig";

const nums = (s: string) => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
/** root = translate(0 Y) translate(ax ay) scale(S) translate(-ax -ay) → [Y, S] */
const rootYS = (s: string) => {
  const n = nums(s);
  return [n[1], n[4]];
};
const run = (rig: ReturnType<typeof createMahaRig>, until: number) => {
  while (rig.time < until - 1e-9) rig.step(Math.min(1 / 60, until - rig.time));
};

describe("rig maskot Maha", () => {
  it("mulai tersembunyi di bawah tepi, besar, dengan tangan menggantung", () => {
    const pose = rigStartPose(1.85);
    const [y, s] = rootYS(pose.root);
    expect(y).toBeGreaterThan(200);
    expect(s).toBe(1.85);
    expect(pose.arm).toContain("rotate(-147.4");
  });

  it("topi mengintip lalu mata muncul sebelum melompat ke ukuran normal", () => {
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5 });
    run(rig, 0.9);
    const [yCap, sCap] = rootYS(rig.pose().root);
    run(rig, 2.0);
    const [yEyes, sEyes] = rootYS(rig.pose().root);
    expect(sCap).toBeCloseTo(1.85, 1);
    expect(sEyes).toBeCloseTo(1.85, 1);
    expect(yEyes).toBeLessThan(yCap); // naik
    expect(yEyes).toBeGreaterThan(20); // masih besar & belum penuh
  });

  it("kedip = bola mata memipih → terpejam (garis) → membuka lagi, bukan fade/tutup geser", () => {
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5 });
    run(rig, 2.28);
    const half = rig.pose();
    expect(half.shut).toBe(false);
    expect(nums(half.eyeL)[3]).toBeLessThan(1); // skala vertikal mengecil
    run(rig, 2.33);
    expect(rig.pose().shut).toBe(true);
    expect(rig.pose().eyeR).toContain(" 0)");
    run(rig, 2.48);
    expect(rig.pose().shut).toBe(false);
    expect(rig.pose().eyeL).toBe("");
  });

  it("berakhir di pose akhir: posisi & skala normal, tangan terangkat", () => {
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5 });
    run(rig, 4.6);
    const [y, s] = rootYS(rig.pose().root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBeCloseTo(1, 2);
    expect(Math.abs(nums(rig.pose().arm)[0])).toBeLessThan(4);
  });

  it("gerak diam-hidup tetap stabil dalam waktu lama (tanpa NaN, tanpa melayang)", () => {
    const rig = createMahaRig({ startScale: 1.55, random: () => 0.37 });
    run(rig, 60);
    const pose = rig.pose();
    for (const v of Object.values(pose)) expect(String(v)).not.toMatch(/NaN|Infinity/);
    const [y, s] = rootYS(pose.root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBeCloseTo(1, 2);
    expect(Math.abs(nums(pose.body)[2])).toBeLessThan(3); // goyang kepala halus
  });

  it("adegan buku (hero landing): mulai tersembunyi di dalam buku, naik, melambai, lalu diam di pose akhir", () => {
    const start = rigStartPose(1, BOOK_SETUP);
    expect(rootYS(start.root)[0]).toBeGreaterThan(100); // di bawah tepi halaman buku
    expect(start.arm).toContain("rotate(-147.4"); // lengan menggantung di balik perut
    const rig = createMahaRig({ startScale: 1, random: () => 0.5, setup: BOOK_SETUP });
    run(rig, 1.05);
    expect(nums(rig.pose().arm)[0]).toBeLessThan(-8); // sedang melambai (lengan miring ke luar)
    run(rig, 1.98);
    expect(rig.pose().shut).toBe(true); // kedip setelah melambai
    run(rig, 3);
    const end = rig.pose();
    const [y, sc] = rootYS(end.root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(sc).toBeCloseTo(1, 2);
    expect(Math.abs(nums(end.arm)[0])).toBeLessThan(2);
  });

  it("senyum hello: mulai dari garis, mekar bersama kedipan ganda, lalu terbuka penuh", () => {
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5 });
    expect(rig.pose().mouth).toBe(0);
    run(rig, 2.15);
    expect(rig.pose().mouth).toBeLessThan(0.01); // belum tersenyum sebelum kedip
    run(rig, 2.5);
    expect(rig.pose().mouth).toBeGreaterThan(0.5); // sedang mekar saat berkedip
    run(rig, 5);
    expect(Math.abs(rig.pose().mouth - 1)).toBeLessThan(0.02);
  });

  it("mata mengikuti kursor setelah adegan masuk (lookAt), lalu kembali tenang saat dilepas", () => {
    const rig = createMahaRig({ startScale: 1, random: () => 0.5, setup: { scene: "pop", armPivot: { x: 54, y: 124 }, armFrom: -72 } });
    rig.lookAt(1, 1); // diabaikan selama adegan masuk
    run(rig, 0.5);
    expect(Math.abs(nums(rig.pose().pupil)[0])).toBeLessThan(0.5);
    run(rig, 2);
    rig.lookAt(1, -1); // kursor di kanan atas
    run(rig, 2.6);
    const [px, py] = nums(rig.pose().pupil);
    expect(px).toBeGreaterThan(1.7); // ±3,4 × skala pupil 0,55
    expect(py).toBeLessThan(-0.9); // −1,8 × 0,6
    expect(px).toBeLessThanOrEqual(2); // tidak pernah sampai tepi bola mata
    run(rig, 9); // tetap menatap kursor, tanpa lirikan acak
    expect(nums(rig.pose().pupil)[0]).toBeGreaterThan(1.7);
    rig.lookAt(null);
    run(rig, 9.6);
    expect(Math.abs(nums(rig.pose().pupil)[0])).toBeLessThan(0.5);
  });

  it("napas idle mengalir mulus per frame (bukan melompat antar 2–3 nilai skala)", () => {
    const rig = createMahaRig({ startScale: 1.55, random: () => 0.37 });
    run(rig, 10);
    // skala vertikal badan selama 1,8 dtk (setengah siklus napas) di 60 fps
    const sy = new Set<number>();
    for (let i = 0; i < 108; i++) {
      rig.step(1 / 60);
      sy.add(nums(rig.pose().body)[4]);
    }
    expect(sy.size).toBeGreaterThan(60);
  });

  it("adegan profil: naik, berpose di depan kamera tripod, dua jepretan dengan kilau kecil muncul-hilang + kedip, lalu tenang", () => {
    const setup: RigSetup = { scene: "profile", armPivot: { x: 54, y: 124 }, armFrom: -48 };
    const start = rigStartPose(1.85, setup);
    expect(rootYS(start.root)[0]).toBeGreaterThan(100);
    expect(rootYS(start.root)[1]).toBe(1);
    expect(start.arm).toContain("rotate(-48 54 124)");
    expect(start.sparks.every((v) => !v)).toBe(true);
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5, setup });
    run(rig, 1.02);
    const first = rig.pose();
    expect(first.shut).toBe(true); // kedip di jepretan pertama
    expect(first.sparks[0]).toBe(true); // kilau kecil pertama muncul
    expect(first.sparks[1]).toBe(false); // kilau berikut belum muncul
    expect(nums(first.pupil)[0]).toBeGreaterThan(1); // menoleh ke kamera di kanan
    run(rig, 1.12);
    expect(rig.pose().sparks[0]).toBe(true); // masih menyala (target padam di 1.15)
    expect(rig.pose().sparks[1]).toBe(true); // kilau kedua menyusul
    run(rig, 1.58);
    expect(rig.pose().sparks.slice(0, 3).every((v) => !v)).toBe(true); // ketiga kilau jepretan 1 sudah padam
    run(rig, 1.67);
    const second = rig.pose();
    expect(second.shut).toBe(true); // kedip di jepretan kedua
    expect(second.sparks[3]).toBe(true); // kilau jepretan kedua (posisi berbeda)
    expect(second.sparks[0]).toBe(false); // kilau jepretan pertama tidak ikut menyala lagi
    run(rig, 3.6);
    const end = rig.pose();
    const [y, s] = rootYS(end.root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBe(1);
    expect(Math.abs(nums(end.arm)[0])).toBeLessThan(1);
    expect(Math.abs(nums(end.body)[2])).toBeLessThan(1);
    expect(Math.abs(nums(end.pupil)[0])).toBeLessThan(1);
    expect(end.sparks.every((v) => !v)).toBe(true);
    expect(end.spark1).toBe("");
  });

  it("adegan lukis (cadangan): naik dengan kuas, menoleh ke kanvas & mengecat, lalu kembali tenang di pose akhir", () => {
    const setup: RigSetup = { scene: "painting", armPivot: { x: 150, y: 128 }, armFrom: 42 };
    const start = rigStartPose(1.85, setup);
    expect(rootYS(start.root)[0]).toBeGreaterThan(100);
    expect(rootYS(start.root)[1]).toBe(1);
    expect(start.arm).toContain("rotate(42 150 128)");
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5, setup });
    run(rig, 1.02);
    expect(rig.pose().shut).toBe(true); // kedip sekali setelah naik
    run(rig, 1.25);
    // menoleh ke kanvas & mengecat: badan miring ke kanan, kuas terangkat, pupil melirik kanan
    expect(nums(rig.pose().body)[2]).toBeGreaterThan(1);
    expect(nums(rig.pose().arm)[0]).toBeLessThan(-2);
    expect(nums(rig.pose().pupil)[0]).toBeGreaterThan(1);
    run(rig, 2.42);
    expect(rig.pose().shut).toBe(true); // kedip kedua setelah selesai mengecat
    run(rig, 3.4);
    const [y, s] = rootYS(rig.pose().root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBe(1);
    expect(Math.abs(nums(rig.pose().arm)[0])).toBeLessThan(1);
    expect(Math.abs(nums(rig.pose().body)[2])).toBeLessThan(1);
    expect(Math.abs(nums(rig.pose().pupil)[0])).toBeLessThan(1);
  });

  it("adegan pop (pita halaman lain): naik dari bawah, tangan ke tempatnya, lalu diam di pose akhir", () => {
    const setup: RigSetup = { scene: "pop", armPivot: { x: 54, y: 124 }, armFrom: -72 };
    const start = rigStartPose(1.85, setup);
    expect(rootYS(start.root)[0]).toBeGreaterThan(100);
    expect(rootYS(start.root)[1]).toBe(1);
    expect(start.arm).toContain("rotate(-72 54 124)");
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5, setup });
    run(rig, 1.03);
    expect(rig.pose().shut).toBe(true); // kedip sekali setelah muncul
    run(rig, 2);
    const [y, s] = rootYS(rig.pose().root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBe(1);
    expect(Math.abs(nums(rig.pose().arm)[0])).toBeLessThan(1);
  });

  it("angguk (pertanyaan Kenalan berganti): kepala turun sedikit + kedip, lalu kembali diam; diabaikan saat adegan masuk", () => {
    const setup: RigSetup = { scene: "pop", armPivot: { x: 0, y: 0 }, armFrom: 0 };
    const rig = createMahaRig({ startScale: 1, random: () => 0.5, setup });
    run(rig, 0.3);
    const before = rootYS(rig.pose().root)[0];
    rig.nod(); // masih adegan masuk: tidak berpengaruh
    run(rig, 0.32);
    expect(rootYS(rig.pose().root)[0]).toBeLessThan(before);
    run(rig, 2);
    rig.nod();
    run(rig, 2.12);
    const dip = rootYS(rig.pose().root)[0];
    expect(dip).toBeGreaterThan(3);
    expect(dip).toBeLessThan(12);
    run(rig, 2.165);
    expect(rig.pose().shut).toBe(true);
    run(rig, 3.5);
    expect(Math.abs(rootYS(rig.pose().root)[0])).toBeLessThan(0.5);
    expect(rig.pose().root).not.toContain("NaN");
  });

  it("adegan peek (poster Kenalan): topi mengintip, naik, kedip dua kali, lalu menunduk & muncul lagi saat pindah pertanyaan", () => {
    const setup: RigSetup = { scene: "peek", armPivot: { x: 0, y: 0 }, armFrom: 0 };
    const rig = createMahaRig({ startScale: 1, random: () => 0.5, setup });
    run(rig, 0.6);
    const capOnly = rootYS(rig.pose().root)[0];
    expect(capOnly).toBeGreaterThan(40); // baru topi & telinga di atas tepi
    run(rig, 1.36);
    expect(rig.pose().shut).toBe(true); // "ha?"
    run(rig, 2.6);
    expect(Math.abs(rootYS(rig.pose().root)[0])).toBeLessThan(1);
    rig.react("next");
    run(rig, 2.82);
    expect(rootYS(rig.pose().root)[0]).toBeGreaterThan(30); // menunduk ke balik tepi
    run(rig, 4);
    expect(Math.abs(rootYS(rig.pose().root)[0])).toBeLessThan(1);
    expect(rig.pose().root).not.toContain("NaN");
  });

  it("adegan wake (sambutan Kenalan): mata terpejam saat naik, membuka, melirik, sorak sorak tangan naik mata senang, lalu tenang", () => {
    const setup: RigSetup = { scene: "wake", armPivot: { x: 0, y: 0 }, armFrom: 0 };
    expect(rigStartPose(1, setup).root).toContain("translate(0 30)");
    const rig = createMahaRig({ startScale: 1, random: () => 0.5, setup });
    run(rig, 0.5);
    expect(rig.pose().shut).toBe(true);
    run(rig, 0.95);
    expect(rig.pose().shut).toBe(false);
    run(rig, 2.5);
    expect(rig.pose().joy).toBe(true); // mata senang, tangan terangkat, mulut terbuka
    expect(rig.pose().shut).toBe(false);
    expect(rig.pose().cheer).toBeGreaterThan(0.8);
    expect(rig.pose().mouth).toBeGreaterThan(0.8);
    run(rig, 4.5);
    expect(rig.pose().joy).toBe(false);
    expect(rig.pose().cheer).toBeLessThan(0.05); // tangan turun lagi (morph kembali ke santai)
    expect(Math.abs(rootYS(rig.pose().root)[0])).toBeLessThan(1);
    expect(rig.pose().root).not.toContain("NaN");
  });
});
