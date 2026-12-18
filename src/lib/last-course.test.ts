import { describe, expect, it } from "vitest";
import { pickCourse } from "./last-course";

describe("pickCourse", () => {
  const courses = ["Ekonomi", "Fisika Dasar", "Kalkulus"];

  it("mendahulukan mata kuliah dari halaman yang sedang dibuka", () => {
    expect(pickCourse("Fisika Dasar", courses, "Kalkulus")).toBe("Fisika Dasar");
  });

  it("memakai mata kuliah terakhir yang masih ada (tanpa beda huruf besar/kecil)", () => {
    expect(pickCourse(undefined, courses, "kalkulus")).toBe("Kalkulus");
  });

  it("mengabaikan mata kuliah terakhir yang sudah dihapus", () => {
    expect(pickCourse(undefined, courses, "Biologi")).toBe("");
  });

  it("memilih otomatis bila pengguna hanya punya satu mata kuliah", () => {
    expect(pickCourse(undefined, ["Statistika"], null)).toBe("Statistika");
    expect(pickCourse(undefined, [], null)).toBe("");
  });
});
