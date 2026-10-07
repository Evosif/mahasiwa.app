import { describe, expect, it } from "vitest";
import { ACTION_LABEL, banActive, banDaysLabel, banMessage, banUntilLabel, ON_BOARD } from "./moderation";

const NOW = new Date("2026-10-05T10:00:00Z").getTime();

describe("banActive", () => {
  it("belum pernah diblokir", () => {
    expect(banActive({ bannedAt: null }, NOW)).toBe(false);
    expect(banActive({}, NOW)).toBe(false);
  });

  it("blokir permanen selalu aktif", () => {
    expect(banActive({ bannedAt: new Date("2026-10-01"), bannedUntil: null }, NOW)).toBe(true);
  });

  it("blokir sementara: aktif sebelum waktunya, lewat setelahnya", () => {
    expect(banActive({ bannedAt: new Date("2026-10-01"), bannedUntil: new Date("2026-10-06") }, NOW)).toBe(true);
    expect(banActive({ bannedAt: new Date("2026-10-01"), bannedUntil: new Date("2026-10-05T09:00:00Z") }, NOW)).toBe(false);
  });
});

describe("label blokir", () => {
  it("durasi & batas waktu", () => {
    expect(banDaysLabel(3)).toBe("3 hari");
    expect(banDaysLabel(0)).toBe("Permanen");
    expect(banUntilLabel({ bannedAt: new Date(), bannedUntil: null })).toBe("permanen");
    expect(banUntilLabel({ bannedAt: new Date(), bannedUntil: new Date("2026-10-06T03:00:00Z") })).toContain("6 Okt 2026");
  });

  it("pesan untuk pengguna, dengan & tanpa alasan", () => {
    expect(banMessage({ bannedAt: new Date(), banReason: "Spam" })).toContain("Alasan: Spam");
    expect(banMessage({ bannedAt: new Date(), banReason: "  " })).not.toContain("Alasan");
    expect(banMessage({ bannedAt: new Date() })).toContain("Akunmu diblokir permanen.");
  });
});

describe("ON_BOARD & ACTION_LABEL", () => {
  it("filter leaderboard mengecualikan blokir/sembunyi/keluar sendiri", () => {
    expect(ON_BOARD).toEqual({ bannedAt: null, hideFromBoard: { $ne: true }, boardOptOut: { $ne: true } });
  });

  it("semua tindakan admin punya label", () => {
    expect(ACTION_LABEL.blokir).toBe("Memblokir");
    expect(ACTION_LABEL["paksa-keluar"]).toContain("Memaksa keluar");
  });
});
