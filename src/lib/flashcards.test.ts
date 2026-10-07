import { describe, expect, it } from "vitest";
import { MASTERED_DAYS, STUDY_CARDS, toDeckCard } from "./flashcards";

const NOW = new Date("2026-10-05T10:00:00Z").getTime();

describe("toDeckCard", () => {
  it("kartu baru: jatuh tempo & belum pernah diulang", () => {
    const c = toDeckCard({ _id: "x", front: "Apa itu X?", back: "X adalah Y" }, NOW);
    expect(c.due).toBe(true); // belum ada dueAt
    expect(c.isNew).toBe(true);
    expect(c.mastered).toBe(false);
    expect(c.srs).toEqual({ ease: 2.5, interval: 0, repetitions: 0 });
  });

  it("kartu terjadwal di masa depan belum jatuh tempo", () => {
    const c = toDeckCard({ _id: "x", front: "f", back: "b", dueAt: new Date(NOW + 86_400_000), interval: 1, repetitions: 1, reviewedAt: new Date(NOW - 1000) }, NOW);
    expect(c.due).toBe(false);
    expect(c.isNew).toBe(false);
  });

  it("kartu 'dikuasai' setelah jarak ≥ 21 hari", () => {
    expect(MASTERED_DAYS).toBe(21);
    const c = toDeckCard({ _id: "x", front: "f", back: "b", interval: 21, repetitions: 5, reviewedAt: new Date() }, NOW);
    expect(c.mastered).toBe(true);
    expect(toDeckCard({ _id: "x", front: "f", back: "b", interval: 20 }, NOW).mastered).toBe(false);
  });

  it("kolom kosong jadi string kosong", () => {
    const c = toDeckCard({ _id: "x" }, NOW);
    expect(c.front).toBe("");
    expect(c.back).toBe("");
    expect(c.topic).toBe("");
  });
});

describe("STUDY_CARDS", () => {
  it("kartu kosakata English Lab lama tidak ikut belajar", () => {
    expect(STUDY_CARDS).toEqual({ kind: { $ne: "vocab" } });
  });
});
