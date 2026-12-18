import { describe, expect, it } from "vitest";
import { createMahaRig, LID_TRAVEL, rigStartPose } from "./maha-rig";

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

  it("kedip = kelopak menyapu turun penuh lalu terbuka lagi (bukan fade)", () => {
    const rig = createMahaRig({ startScale: 1.85, random: () => 0.5 });
    run(rig, 2.3);
    expect(nums(rig.pose().lid)[1]).toBeCloseTo(LID_TRAVEL, 0);
    run(rig, 2.46);
    expect(nums(rig.pose().lid)[1]).toBe(0);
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
    for (const v of Object.values(pose)) expect(v).not.toMatch(/NaN|Infinity/);
    const [y, s] = rootYS(pose.root);
    expect(Math.abs(y)).toBeLessThan(1);
    expect(s).toBeCloseTo(1, 2);
    expect(Math.abs(nums(pose.body)[2])).toBeLessThan(3); // goyang kepala halus
  });
});
