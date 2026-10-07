import { describe, expect, it } from "vitest";
import { googleErrorMessage } from "./google-errors";

describe("googleErrorMessage", () => {
  it("kode tetap diterjemahkan", () => {
    expect(googleErrorMessage("google_batal")).toContain("dibatalkan");
    expect(googleErrorMessage("google_email")).toContain("belum terverifikasi");
    expect(googleErrorMessage("diblokir")).toContain("diblokir");
  });

  it("kode asing / kosong → string kosong (teks URL tidak pernah ditampilkan)", () => {
    expect(googleErrorMessage("hack<script>")).toBe("");
    expect(googleErrorMessage(null)).toBe("");
    expect(googleErrorMessage(undefined)).toBe("");
  });
});
