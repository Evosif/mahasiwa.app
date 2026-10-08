import { afterAll, describe, expect, it, vi } from "vitest";

/**
 * Regresi keamanan sesi: TIDAK BOLEH ada kunci cadangan publik. Dulu authSecret() jatuh ke konstanta
 * publik "dev-secret-change-me" bila AUTH_SECRET kosong, sehingga siapa pun bisa menandatangani cookie
 * sesi untuk userId mana pun (ObjectId bocor lewat URL avatar di Leaderboard) — dibuktikan dengan
 * memalsukan token lewat jalur verifikasi yang sama (SignJWT + jwtVerify seperti src/lib/auth.ts).
 * Sekarang server menolak jalan tanpa AUTH_SECRET yang rahasia.
 */

const original = process.env.AUTH_SECRET;

async function freshSecret() {
  vi.resetModules();
  return (await import("./secret")).authSecret;
}

afterAll(() => {
  if (original === undefined) delete process.env.AUTH_SECRET;
  else process.env.AUTH_SECRET = original;
  vi.resetModules();
});

describe("authSecret", () => {
  it("AUTH_SECRET kosong → menolak jalan, bukan memakai kunci publik yang bisa dipalsukan siapa pun", async () => {
    delete process.env.AUTH_SECRET; // kondisi kloning baru tanpa .env.local
    const authSecret = await freshSecret();
    expect(() => authSecret()).toThrow(/AUTH_SECRET/);
  });

  it("AUTH_SECRET kurang dari 32 karakter → ditolak", async () => {
    process.env.AUTH_SECRET = "pendek";
    const authSecret = await freshSecret();
    expect(() => authSecret()).toThrow(/AUTH_SECRET/);
  });

  it("AUTH_SECRET ≥ 32 karakter dipakai apa adanya", async () => {
    process.env.AUTH_SECRET = "k".repeat(43);
    const authSecret = await freshSecret();
    expect(new TextDecoder().decode(authSecret())).toBe("k".repeat(43));
  });
});
