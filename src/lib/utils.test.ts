import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cn, escapeRegex, fold, formatBytes, formatNumber, shuffle, timeAgo } from "./utils";

describe("formatNumber", () => {
  it("pemisah ribuan Indonesia", () => {
    expect(formatNumber(1250)).toBe("1.250");
    expect(formatNumber(0)).toBe("0");
  });
});

describe("timeAgo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-05T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("label waktu yang lalu", () => {
    const now = Date.now();
    expect(timeAgo(new Date(now - 30_000))).toBe("baru saja");
    expect(timeAgo(new Date(now - 5 * 60_000))).toBe("5 menit lalu");
    expect(timeAgo(new Date(now - 3 * 3600_000))).toBe("3 jam lalu");
    expect(timeAgo(new Date(now - 2 * 86_400_000))).toBe("2 hari lalu");
    expect(timeAgo(new Date("2026-01-05T10:00:00Z"))).toMatch(/2026/); // >30 hari → tanggal
  });
});

describe("formatBytes", () => {
  it("ukuran file yang ramah dibaca", () => {
    expect(formatBytes(null)).toBe("");
    expect(formatBytes(0)).toBe("");
    expect(formatBytes(500)).toBe("1 KB"); // minimal 1 KB
    expect(formatBytes(1024 * 1024 * 2.4)).toBe("2.4 MB");
  });
});

describe("fold", () => {
  it("huruf kecil tanpa aksen, untuk pencarian", () => {
    expect(fold("Réaksi")).toBe("reaksi");
    expect(fold("Ökonomi")).toBe("okonomi"); // O + tanda titik atas dua → o
  });
});

describe("escapeRegex", () => {
  it("teks aman dipakai di RegExp", () => {
    expect(escapeRegex("a.b*c")).toBe("a\\.b\\*c");
    expect(new RegExp(`^${escapeRegex("2+2=4 (ya)")}$`).test("2+2=4 (ya)")).toBe(true);
  });
});

describe("shuffle", () => {
  it("hasil acak berisi anggota yang sama", () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(list);
    expect(out).toHaveLength(8);
    expect([...out].sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); // input tidak diubah
  });

  it("daftar kosong & satu anggota", () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle(["x"])).toEqual(["x"]);
  });
});

describe("cn", () => {
  it("menggabungkan class bersyarat", () => {
    expect(cn("a", "b")).toBe("a b");
    expect(cn("a", false && "b", "c")).toBe("a c");
  });
});
