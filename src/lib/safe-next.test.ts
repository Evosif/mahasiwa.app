import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("menerima jalur di situs ini", () => {
    expect(safeNext("/streak")).toBe("/streak");
    expect(safeNext("/onboarding?edit=1")).toBe("/onboarding?edit=1");
  });
  it("menolak alamat ke situs lain", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "evil.com", "", null, undefined, 5]) {
      expect(safeNext(bad)).toBeNull();
    }
  });
  it("menolak tujuan yang terlalu panjang", () => {
    expect(safeNext("/" + "a".repeat(400))).toBeNull();
  });
});
