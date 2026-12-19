import { describe, expect, it } from "vitest";
import { noEmDash, noEmDashStream } from "./dash";

const D = "\u2014";

describe("noEmDash (keluaran AI tanpa tanda pisah panjang)", () => {
  it("sisipan di tengah kalimat jadi koma", () => {
    expect(noEmDash(`Fotosintesis ${D} proses membuat makanan ${D} terjadi di daun.`)).toBe("Fotosintesis, proses membuat makanan, terjadi di daun.");
  });

  it("label tebal jadi titik dua, butir di awal baris jadi butir biasa", () => {
    expect(noEmDash(`**Inflasi** ${D} harga naik terus`)).toBe("**Inflasi**: harga naik terus");
    expect(noEmDash(`${D} poin satu\n  ${D} poin dua`)).toBe("- poin satu\n  - poin dua");
  });

  it("sel tabel & nilai kosong jadi tanda hubung, JSON tetap valid", () => {
    expect(noEmDash(`| A | ${D} |`)).toBe("| A | - |");
    const json = noEmDash(`{"a":"${D}","b":"x ${D} y"}`);
    expect(JSON.parse(json)).toEqual({ a: "-", b: "x, y" });
  });

  it("tidak meninggalkan tanda baca ganda", () => {
    expect(noEmDash(`selesai ${D}.`)).toBe("selesai.");
    expect(noEmDash(`(${D} catatan)`)).toBe("(catatan)");
    expect(noEmDash("tanpa tanda pisah")).toBe("tanpa tanda pisah");
  });

  it("streaming: spasi di ujung potongan ditahan supaya hasilnya sama dengan teks utuh", () => {
    const s = noEmDashStream();
    const out = ["Ini kata ", `${D} lalu`, " lanjut ", "lagi."].map((c) => s.push(c)).join("") + s.flush();
    expect(out).toBe("Ini kata, lalu lanjut lagi.");
    expect(out).not.toContain(D);
  });
});
