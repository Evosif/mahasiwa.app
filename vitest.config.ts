import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Unit test untuk fungsi murni di src/lib (parser, SRS, level, tanggal, dsb.) — bukan E2E/UI.
 * `server-only` digantikan modul kosong supaya lib server tetap bisa dimuat di vitest.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./src/test/server-only.ts", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
