import { describe, expect, it } from "vitest";
import { chapterRange, defaultNoteSettings, NOTE_LANGUAGES, NOTE_MODES, NOTE_TONES, parseNoteSettings } from "./note-settings";

describe("parseNoteSettings", () => {
  it("nilai sah dipakai, nilai asing jatuh ke bawaan", () => {
    expect(parseNoteSettings({ mode: "kilat", tone: "akademis", language: "en" })).toEqual({ mode: "kilat", tone: "akademis", language: "en" });
    expect(parseNoteSettings({ mode: "super", tone: 5, language: "jv" })).toEqual({ mode: "standar", tone: "santai", language: "id" });
    expect(parseNoteSettings({})).toEqual({ mode: "standar", tone: "santai", language: "id" });
  });

  it("gaya bawaan bisa ditentukan (mis. dari profil formal)", () => {
    expect(parseNoteSettings({}, "formal").tone).toBe("formal");
  });

  it("pilihan lama di database (null) tetap aman", () => {
    expect(parseNoteSettings({ mode: null, tone: null, language: null })).toEqual({ mode: "standar", tone: "santai", language: "id" });
  });
});

describe("defaultNoteSettings", () => {
  it("ringkas / waktu sempit → Kilat", () => {
    expect(defaultNoteSettings({ styles: ["ringkas"] }).mode).toBe("kilat");
    expect(defaultNoteSettings({ dailyMinutes: 10 }).mode).toBe("kilat");
    expect(defaultNoteSettings({ struggles: ["waktu"] }).mode).toBe("kilat");
  });

  it("waktu panjang / mau mendalam → Lengkap", () => {
    expect(defaultNoteSettings({ dailyMinutes: 60 }).mode).toBe("lengkap");
    expect(defaultNoteSettings({ styles: ["mendalam"] }).mode).toBe("lengkap");
  });

  it("dua-duanya atau tidak jelas → Standar", () => {
    expect(defaultNoteSettings({ styles: ["ringkas", "mendalam"] }).mode).toBe("standar");
    expect(defaultNoteSettings(null).mode).toBe("standar");
  });

  it("gaya bahasa mengikuti profil", () => {
    expect(defaultNoteSettings({ tone: "formal" }).tone).toBe("formal");
    expect(defaultNoteSettings(null).tone).toBe("santai");
  });
});

describe("chapterRange", () => {
  it("rentang bab per mode", () => {
    expect(chapterRange("kilat")).toContain("3–8");
    expect(chapterRange("lengkap")).toContain("6–16");
    expect(chapterRange("standar")).toContain("4–12");
    expect(chapterRange()).toContain("4–12");
  });
});

describe("daftar pilihan", () => {
  it("kunci mode/gaya/bahasa konsisten dengan daftarnya", () => {
    expect(NOTE_MODES.map((m) => m.key)).toEqual(["kilat", "standar", "lengkap"]);
    expect(NOTE_TONES.map((t) => t.key)).toEqual(["santai", "formal", "akademis"]);
    expect(NOTE_LANGUAGES.map((l) => l.key)).toEqual(["id", "en"]);
  });
});
