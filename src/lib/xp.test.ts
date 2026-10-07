import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestStreak, liveStreak } from "./xp";

describe("bestStreak", () => {
  it("kosong → 0", () => {
    expect(bestStreak([])).toBe(0);
  });

  it("hari berturut-turut terpanjang", () => {
    expect(bestStreak(["2026-10-01", "2026-10-02", "2026-10-03"])).toBe(3);
    expect(bestStreak(["2026-10-01", "2026-10-02", "2026-10-04", "2026-10-05"])).toBe(2);
    expect(bestStreak(["2026-10-01", "2026-10-05", "2026-10-09"])).toBe(1);
  });

  it("tanggal ganda & tak berurut tetap dihitung benar", () => {
    expect(bestStreak(["2026-10-03", "2026-10-01", "2026-10-02", "2026-10-02"])).toBe(3);
  });

  it("rekor di tengah, bukan di akhir", () => {
    expect(bestStreak(["2026-10-01", "2026-10-02", "2026-10-03", "2026-10-10"])).toBe(3);
  });
});

describe("liveStreak", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-05T10:00:00Z")); // 17:00 WIB, hari ini = 2026-10-05
  });
  afterEach(() => vi.useRealTimers());

  it("aktif hari ini → streak tetap", () => {
    expect(liveStreak({ streak: 7, lastActiveDate: "2026-10-05" })).toBe(7);
  });

  it("terakhir aktif kemarin → streak masih hidup", () => {
    expect(liveStreak({ streak: 7, lastActiveDate: "2026-10-04" })).toBe(7);
  });

  it("lebih lama dari itu → 0 (putus)", () => {
    expect(liveStreak({ streak: 7, lastActiveDate: "2026-10-03" })).toBe(0);
    expect(liveStreak({ streak: 7, lastActiveDate: "" })).toBe(0);
  });
});
