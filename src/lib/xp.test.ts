import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestStreak, liveStreak, MAX_FREEZES, missedDays, nextDayState } from "./xp";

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

describe("nextDayState (streak, XP harian, pelindung)", () => {
  const today = "2026-10-05";
  const yesterday = "2026-10-04";

  it("hari yang sama → streak tetap, XP harian bertambah", () => {
    expect(nextDayState({ streak: 3, lastActiveDate: today, dailyXp: 10 }, 5, today, yesterday)).toEqual({ streak: 3, dailyXp: 15, freezeEarned: false });
  });

  it("aktif kemarin → streak +1, XP harian mulai dari nol", () => {
    expect(nextDayState({ streak: 3, lastActiveDate: yesterday, dailyXp: 40 }, 5, today, yesterday)).toEqual({ streak: 4, dailyXp: 5, freezeEarned: false });
  });

  it("putus → streak mulai lagi dari 1", () => {
    expect(nextDayState({ streak: 9, lastActiveDate: "2026-10-01" }, 5, today, yesterday).streak).toBe(1);
    expect(nextDayState({}, 5, today, yesterday).streak).toBe(1);
  });

  it("streak mencapai kelipatan 7 → dapat pelindung, kecuali sudah penuh", () => {
    expect(nextDayState({ streak: 6, lastActiveDate: yesterday, streakFreezes: 0 }, 1, today, yesterday).freezeEarned).toBe(true);
    expect(nextDayState({ streak: 13, lastActiveDate: yesterday, streakFreezes: 1 }, 1, today, yesterday).freezeEarned).toBe(true);
    expect(nextDayState({ streak: 6, lastActiveDate: yesterday, streakFreezes: MAX_FREEZES }, 1, today, yesterday).freezeEarned).toBe(false);
    // XP kedua di hari yang sama tidak memberi pelindung lagi
    expect(nextDayState({ streak: 7, lastActiveDate: today, streakFreezes: 1 }, 1, today, yesterday).freezeEarned).toBe(false);
  });
});

describe("missedDays", () => {
  it("menghitung hari yang terlewat di antara hari aktif terakhir dan hari ini", () => {
    expect(missedDays("2026-10-05", "2026-10-05")).toBe(0);
    expect(missedDays("2026-10-04", "2026-10-05")).toBe(0);
    expect(missedDays("2026-10-03", "2026-10-05")).toBe(1);
    expect(missedDays("2026-10-02", "2026-10-05")).toBe(2);
  });

  it("belum pernah aktif → tak terhingga (tidak bisa dilindungi)", () => {
    expect(missedDays("", "2026-10-05")).toBe(Infinity);
    expect(missedDays(null, "2026-10-05")).toBe(Infinity);
  });
});
