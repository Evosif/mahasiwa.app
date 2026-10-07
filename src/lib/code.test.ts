import { describe, expect, it } from "vitest";
import { codeLanguageLabel, highlightCode } from "./code";

describe("codeLanguageLabel", () => {
  it("nama bahasa untuk label blok kode", () => {
    expect(codeLanguageLabel("python")).toBe("Python");
    expect(codeLanguageLabel("py")).toBe("Python");
    expect(codeLanguageLabel("cpp")).toBe("C++");
    expect(codeLanguageLabel("matlab")).toBe("MATLAB");
    expect(codeLanguageLabel("bash")).toBe("Terminal");
  });

  it("bentuk lain & tak dikenal", () => {
    expect(codeLanguageLabel("HTML")).toBe("HTML");
    expect(codeLanguageLabel("arduino")).toBe("Arduino");
    expect(codeLanguageLabel("bahasa baru")).toBe("Bahasa baru");
    expect(codeLanguageLabel("")).toBe("");
    expect(codeLanguageLabel(null)).toBe("");
  });
});

describe("highlightCode", () => {
  it("kode berwarna untuk bahasa yang dikenal", () => {
    const nodes = highlightCode("def f():\n  return 1", "python");
    expect(Array.isArray(nodes)).toBe(true);
    expect(nodes.length).toBeGreaterThan(0);
  });

  it("alias juga dikenal, bahasa tak dikenal dideteksi otomatis", () => {
    expect(highlightCode("SELECT * FROM t", "sql").length).toBeGreaterThan(0);
    expect(highlightCode("x = 1", "tidak-ada").length).toBeGreaterThan(0);
    expect(highlightCode("x = 1", null).length).toBeGreaterThan(0);
  });

  it("kode kosong tetap aman", () => {
    expect(highlightCode("", "python")).toEqual([]);
  });
});
