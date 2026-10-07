import { describe, expect, it } from "vitest";
import { campusByCode, campusShortName, matchesCampus, resolveCampus, searchCampuses } from "./campuses";

const UI = { code: "001002", name: "Universitas Indonesia" } as const;

describe("resolveCampus & campusByCode", () => {
  it("kampus resmi lewat kode", () => {
    expect(resolveCampus(UI.code)?.name).toBe("Universitas Indonesia");
    expect(campusByCode("tidak-ada")).toBeUndefined();
    expect(resolveCampus(null, null)).toBeUndefined();
  });

  it("nama teks bebas hanya sah bila persis satu kampus resmi", () => {
    expect(resolveCampus(null, "Universitas Indonesia")?.code).toBe(UI.code);
    expect(resolveCampus(null, "UI")).toBeUndefined(); // singkatan ambigu, bukan nama resmi
  });
});

describe("searchCampuses", () => {
  it("menemukan kampus dari nama, domain, dan singkatan", () => {
    expect(searchCampuses("universitas indonesia").some((c) => c.code === UI.code)).toBe(true);
    expect(searchCampuses("ui").some((c) => c.code === UI.code)).toBe(true);
    expect(searchCampuses("ui").some((c) => c.domain === "ui.ac.id")).toBe(true);
  });

  it("kueri pendek/ kosong tidak mencari", () => {
    expect(searchCampuses("")).toEqual([]);
    expect(searchCampuses("u")).toEqual([]);
  });

  it("hasil dibatasi dan berurut dari kecocokan terbaik", () => {
    const out = searchCampuses("universitas", 15);
    expect(out.length).toBeLessThanOrEqual(15);
    expect(out.length).toBeGreaterThan(10); // PDDikti: ratusan universitas
  });

  it("matchesCampus: kosong cocok semua, teks harus benar-benar cocok", () => {
    expect(matchesCampus({ ...UI, province: "x" }, "  ")).toBe(true);
    expect(matchesCampus({ ...UI, province: "x" }, "universitas indonesia")).toBe(true);
    expect(matchesCampus({ ...UI, province: "x" }, "sekolah memasak")).toBe(false);
  });
});

describe("campusShortName", () => {
  it("UIN/IAIN/STAIN disingkat", () => {
    const uin = campusByCode("201038")!;
    expect(uin.name.startsWith("Universitas Islam Negeri")).toBe(true);
    expect(campusShortName(uin)).toMatch(/^UIN /);
  });

  it("domain singkat dipakai sebagai nama pendek", () => {
    const ui = campusByCode(UI.code)!;
    expect(ui.domain).toBe("ui.ac.id");
    expect(campusShortName(ui)).toBe("UI");
  });

  it("tanpa domain pendek → nama lengkap", () => {
    const noDomain = { code: "084044", name: "Akademi Administrasi Rumah Sakit Mataram", province: "x" };
    expect(campusShortName(noDomain)).toBe("Akademi Administrasi Rumah Sakit Mataram");
  });
});
