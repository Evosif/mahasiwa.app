/** Satu sel CSV: tanda kutip untuk koma/baris baru; awalan = + - @ dinetralkan supaya tidak dijalankan sebagai rumus di Excel. */
const csvCell = (v: unknown) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Tabel → teks CSV (dengan BOM supaya Excel membaca UTF-8). */
export const toCsv = (head: string[], rows: unknown[][]) => "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
