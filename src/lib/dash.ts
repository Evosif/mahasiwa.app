/**
 * Pemilik tidak mau ada tanda pisah panjang (U+2014) di mana pun di aplikasi (2026-12-19), termasuk teks buatan AI.
 * Model AI suka memakainya, jadi semua keluaran AI dibersihkan di sini (bukan lewat prompt, supaya kualitas catatan
 * tidak berubah). Dipakai di `chat`, `chatJSON`, dan `chatStream` (`src/lib/ai.ts`).
 */
const DASH = "\u2014";

/** `atLineStart` = awal `text` juga awal baris (false untuk potongan stream di tengah kalimat). */
export function noEmDash(text: string, atLineStart = true): string {
  if (!text.includes(DASH)) return text;
  return (
    text
      // sel tabel / nilai kosong (hanya U+2014 di antara garis tabel atau tanda kutip) → tanda hubung biasa
      .replace(/(\|[ \t]*)\u2014(?=[ \t]*\|)/g, "$1-")
      .replace(/(["'])\u2014(?=["'])/g, "$1-")
      // label tebal: "**Istilah**" + U+2014 + "arti" → "**Istilah**: arti"
      .replace(/(\*\*|__)[ \t]*\u2014[ \t]*/g, "$1: ")
      // di awal baris (dipakai sebagai butir) → butir Markdown biasa
      .replace(/(^|\n)([ \t]*)\u2014[ \t]*/g, (m, nl: string, sp: string, at: number) => (at === 0 && !nl && !atLineStart ? m : `${nl}${sp}- `))
      // sisanya (sisipan di tengah kalimat) → koma
      .replace(/[ \t]*\u2014[ \t]*/g, ", ")
      .replace(/,[ \t]*,/g, ",")
      .replace(/,[ \t]*([.:;!?)])/g, "$1")
      .replace(/\([ \t]*,[ \t]*/g, "(")
  );
}

/**
 * Versi untuk teks yang mengalir per potongan (streaming): spasi di ujung potongan ditahan sampai potongan berikutnya,
 * supaya "kata " + (U+2014) "lanjut" menjadi "kata, lanjut" (bukan "kata , lanjut"). Panggil `flush()` di akhir.
 */
export function noEmDashStream() {
  let held = "";
  let lineStart = true;
  return {
    push(chunk: string) {
      let x = held + chunk;
      held = "";
      const tail = /[ \t]+$/.exec(x);
      if (tail) {
        held = tail[0];
        x = x.slice(0, -tail[0].length);
      }
      const out = noEmDash(x, lineStart);
      if (out) lineStart = out.endsWith("\n");
      return out;
    },
    flush() {
      const x = held;
      held = "";
      return x;
    },
  };
}
