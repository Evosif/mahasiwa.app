import { describe, expect, it } from "vitest";
import { createMahaRig, rigStartPose, type RigSetup } from "./maha-rig";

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

  it("adegan profil: naik dengan kuas, kedip, menoleh ke kanvas & mengecat, lalu kembali tenang di pose akhir", () => {
    const setup: RigSetup = { scene: "profile", armPivot: { x: 150, y: 128 }, armFrom: 42 };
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
});
