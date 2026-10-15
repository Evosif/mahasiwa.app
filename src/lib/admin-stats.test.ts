import { describe, expect, it } from "vitest";
import { change, countByDay, diffDays, eventLabel, pct, series, weekOf } from "./admin-stats";

describe("persen & perubahan", () => {
  it("pct", () => {
    expect(pct(25, 100)).toBe(25);
    expect(pct(1, 3)).toBe(33);
    expect(pct(10, 0)).toBe(0);
  });

  it("change dibanding periode sebelumnya", () => {
    expect(change(150, 100)).toBe(50);
    expect(change(50, 100)).toBe(-50);
    expect(change(10, 0)).toBeUndefined();
  });
});

describe("tanggal", () => {
  it("diffDays", () => {
    expect(diffDays("2026-10-01", "2026-10-05")).toBe(4);
    expect(diffDays("2026-10-05", "2026-10-05")).toBe(0);
    expect(diffDays("2026-10-05", "2026-10-01")).toBe(-4);
  });

  it("weekOf: Senin minggu itu", () => {
    expect(weekOf("2026-10-05")).toBe("2026-10-05"); // Senin
    expect(weekOf("2026-10-07")).toBe("2026-10-05"); // Rabu
    expect(weekOf("2026-10-04")).toBe("2026-09-28"); // Minggu → Senin sebelumnya
  });
});

describe("deret & hitungan", () => {
  it("series mengisi 0 untuk hari tanpa data", () => {
    expect(series(["a", "b", "c"], new Map([["a", 2], ["c", 5]]))).toEqual([2, 0, 5]);
  });

  it("countByDay menghitung tiap tanggal", () => {
    expect(countByDay(["x", "x", "y"])).toEqual(new Map([["x", 2], ["y", 1]]));
  });
});

describe("eventLabel", () => {
  it("kejadian terkenal punya kalimat", () => {
    expect(eventLabel("kuis-selesai")).toBe("Menyelesaikan kuis");
    expect(eventLabel("jelaskan")).toBe("Menjelaskan dengan kata sendiri (lama)");
    expect(eventLabel("kunjungan")).toBe("Membuka aplikasi");
  });

  it("halaman yang dibuka ('buka:*')", () => {
    expect(eventLabel("buka:mindmap")).toBe("Membuka Mind Map");
    expect(eventLabel("buka:tidak-ada")).toBe("Membuka tidak-ada");
  });

  it("fitur lama tetap terbaca, kejadian asing apa adanya", () => {
    expect(eventLabel("buat-duel")).toContain("duel (lama)");
    expect(eventLabel("kejadian-baru")).toBe("kejadian-baru");
  });
});
