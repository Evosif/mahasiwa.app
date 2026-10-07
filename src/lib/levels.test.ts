import { describe, expect, it } from "vitest";
import { levelFromXp } from "./levels";

describe("levelFromXp", () => {
  it("XP 0 = Level 1, tanpa progres", () => {
    const r = levelFromXp(0);
    expect(r.level).toBe(1);
    expect(r.progress).toBe(0);
    expect(r.current).toBe(0);
    expect(r.needed).toBe(50);
  });

  it("tepat di batas level: XP 50 = Level 2", () => {
    const r = levelFromXp(50);
    expect(r.level).toBe(2);
    expect(r.progress).toBe(0);
  });

  it("setengah jalan ke level berikutnya", () => {
    const r = levelFromXp(25);
    expect(r.level).toBe(1);
    expect(r.progress).toBe(0.5);
  });

  it("XP negatif dijepit ke Level 1", () => {
    expect(levelFromXp(-10).level).toBe(1);
  });

  it("XP untuk level n = 50·(n−1)² (batas-batas level)", () => {
    expect(levelFromXp(50 * 16 - 1).level).toBe(4); // satu XP sebelum batas Level 5
    expect(levelFromXp(50 * 16).level).toBe(5);
    expect(levelFromXp(50 * 19 * 19).level).toBe(20);
  });

  it("di atas semua batas daftar lama: level tetap naik", () => {
    const r = levelFromXp(50 * 21 * 21); // XP untuk level 22
    expect(r.level).toBe(22);
    expect(r.needed).toBe(50 * (22 * 22 - 21 * 21));
  });
});
