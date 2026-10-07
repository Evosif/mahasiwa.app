import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { intervalLabel, nextInterval, schedule } from "./srs";

// schedule() memakai Date.now(); dibekukan supaya deterministik
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-05T10:00:00Z"));
});
afterEach(() => vi.useRealTimers());

/** SM-2 yang disesuaikan: jarak hari berikutnya untuk tiap nilai. */
describe("nextInterval", () => {
  it("kartu baru: Sulit/Bisa → besok, Mudah → 4 hari", () => {
    expect(nextInterval({ repetitions: null }, 1)).toBe(1);
    expect(nextInterval({ repetitions: null }, 2)).toBe(1);
    expect(nextInterval({ repetitions: null }, 3)).toBe(4);
  });

  it("Lupa selalu 0 (ulang sebentar lagi)", () => {
    expect(nextInterval({ repetitions: 5, interval: 30, ease: 2.5 }, 0)).toBe(0);
  });

  it("kartu berulang: Sulit ×1,2, Bisa ×ease, Mudah lebih lama dari Bisa", () => {
    const card = { repetitions: 3, interval: 10, ease: 2.5 };
    const hard = nextInterval(card, 1);
    const good = nextInterval(card, 2);
    const easy = nextInterval(card, 3);
    expect(hard).toBe(12); // max(11, 12)
    expect(good).toBe(25); // max(11, 25)
    expect(easy).toBe(33); // max(12, 32.5, 26) dibulatkan
    expect(easy).toBeGreaterThan(good);
  });

  it("jarak naik minimal 1 hari walau ease kecil", () => {
    expect(nextInterval({ repetitions: 5, interval: 20, ease: 1.3 }, 2)).toBe(26); // max(21, 26)
  });

  it("dibatasi 365 hari", () => {
    expect(nextInterval({ repetitions: 10, interval: 300, ease: 2.5 }, 2)).toBe(365);
  });
});

describe("schedule", () => {
  it("Lupa: ease turun 0,2, repetisi reset, jatuh tempo ±10 menit", () => {
    const r = schedule({ repetitions: 4, interval: 15, ease: 2.5 }, 0);
    expect(r.interval).toBe(0);
    expect(r.ease).toBeCloseTo(2.3);
    expect(r.repetitions).toBe(0);
    expect(r.dueAt.getTime()).toBeGreaterThan(Date.now());
    expect(r.dueAt.getTime() - Date.now()).toBeLessThan(11 * 60_000);
  });

  it("ease dibatasi 1,3–3,5", () => {
    expect(schedule({ ease: 1.3, interval: 5, repetitions: 2 }, 1).ease).toBeCloseTo(1.3);
    expect(schedule({ ease: 3.5, interval: 5, repetitions: 2 }, 3).ease).toBeCloseTo(3.5);
  });

  it("kartu baru dijawab Bisa: besok, repetisi 1, ease tetap", () => {
    const r = schedule({}, 2);
    expect(r.interval).toBe(1);
    expect(r.repetitions).toBe(1);
    expect(r.ease).toBeCloseTo(2.5);
  });
});

describe("intervalLabel", () => {
  it("label singkat sesuai jarak", () => {
    expect(intervalLabel(0)).toBe("10 mnt");
    expect(intervalLabel(1)).toBe("besok");
    expect(intervalLabel(5)).toBe("5 hari");
    expect(intervalLabel(14)).toBe("2 mgg");
    expect(intervalLabel(45)).toBe("2 bln");
    expect(intervalLabel(365)).toBe("1 thn");
  });
});
