import { describe, expect, it } from "vitest";
import { clientIp } from "./rate-limit";

/**
 * Regresi keamanan batas permintaan: `X-Forwarded-For` dari klien tidak boleh dipercaya.
 * Dulu clientIp() mengambil entri PERTAMA header itu, sehingga memutar-mutar nilai header
 * mengakali semua batas per-IP (login bisa ditebak sandinya tanpa batas — dibuktikan
 * scripts/pentest/exploit-xff-bypass.mjs). Sekarang header hanya dibaca di belakang proksi
 * tepercaya (`TRUSTED_PROXY=1`) dan diambil entri TERAKHIRNYA (proksi menambahkan IP asli).
 */

const req = (headers: Record<string, string>) => new Request("http://localhost/api", { headers });

describe("clientIp", () => {
  it("tanpa TRUSTED_PROXY: header dari klien diabaikan (semua satu klien)", () => {
    delete process.env.TRUSTED_PROXY;
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("local");
    expect(clientIp(req({ "x-real-ip": "9.9.9.9" }))).toBe("local");
    expect(clientIp(new Request("http://localhost/api"))).toBe("local");
  });

  it("TRUSTED_PROXY=1: entri TERAKHIR XFF yang dipakai (entri pertama bisa dipalsukan klien)", () => {
    process.env.TRUSTED_PROXY = "1";
    try {
      expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }))).toBe("5.6.7.8");
      expect(clientIp(req({ "x-forwarded-for": "1.2.3.4" }))).toBe("1.2.3.4");
      expect(clientIp(req({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
      expect(clientIp(new Request("http://localhost/api"))).toBe("local");
    } finally {
      delete process.env.TRUSTED_PROXY;
    }
  });
});
