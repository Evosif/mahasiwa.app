import { describe, expect, it } from "vitest";
import { BOUNCE_SEC, duration, sectionLabel, sectionOf } from "./usage";

describe("sectionOf", () => {
  it("bagian aplikasi dari alamat halaman", () => {
    expect(sectionOf("/dashboard")).toBe("dashboard");
    expect(sectionOf("/materi")).toBe("daftar-materi");
    expect(sectionOf("/materi/507f1f77bcf86cd799439011")).toBe("materi");
    expect(sectionOf("/materi/507f1f77bcf86cd799439011/bab/2")).toBe("bab");
    expect(sectionOf("/materi/507f1f77bcf86cd799439011/kuis")).toBe("kuis");
    expect(sectionOf("/materi/507f1f77bcf86cd799439011/tutor?x=1")).toBe("chat");
    expect(sectionOf("/materi/507f1f77bcf86cd799439011/cetak")).toBe("dokumen");
    expect(sectionOf("/kuis/507f1f77bcf86cd799439011")).toBe("kuis");
    expect(sectionOf("/leaderboard")).toBe("leaderboard");
  });

  it("alamat tak dikenal → 'lainnya'", () => {
    expect(sectionOf("/halo")).toBe("lainnya");
    expect(sectionOf("/")).toBe("lainnya");
  });
});

describe("sectionLabel", () => {
  it("nama yang mudah dibaca", () => {
    expect(sectionLabel("bab")).toBe("Membaca bab");
    expect(sectionLabel("chat")).toBe("Chat AI");
    expect(sectionLabel("lainnya")).toBe("Lainnya");
    expect(sectionLabel("tidak-ada")).toBe("tidak-ada");
  });
});

describe("duration", () => {
  it("detik → label waktu", () => {
    expect(duration(40)).toBe("40 dtk");
    expect(duration(720)).toBe("12 mnt");
    expect(duration(3900)).toBe("1 j 5 mnt");
    expect(duration(3600)).toBe("1 j");
  });
});

describe("BOUNCE_SEC", () => {
  it("sesi 'langsung keluar' di bawah 30 detik", () => {
    expect(BOUNCE_SEC).toBe(30);
  });
});
