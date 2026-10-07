import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, dayWIB, startOfDayWIB, todayWIB } from "./date";

describe("dayWIB", () => {
  it("tanggal WIB dari waktu UTC (UTC+7)", () => {
    expect(dayWIB(new Date("2026-10-05T16:59:59Z"))).toBe("2026-10-05"); // 23:59:59 WIB
    expect(dayWIB(new Date("2026-10-05T17:00:00Z"))).toBe("2026-10-06"); // 00:00:00 WIB
  });
});

describe("todayWIB", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-05T10:00:00Z")); // 17:00 WIB
  });
  afterEach(() => vi.useRealTimers());

  it("hari ini dan offset hari sebelumnya", () => {
    expect(todayWIB()).toBe("2026-10-05");
    expect(todayWIB(1)).toBe("2026-10-04");
    expect(todayWIB(7)).toBe("2026-09-28");
  });
});

describe("startOfDayWIB", () => {
  it("00:00 WIB dari tanggal", () => {
    const d = startOfDayWIB("2026-10-05");
    expect(d.toISOString()).toBe("2026-10-04T17:00:00.000Z");
  });
});

describe("addDays", () => {
  it("menambah & mengurangi lintas bulan/tahun", () => {
    expect(addDays("2026-10-05", 3)).toBe("2026-10-08");
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });
});
