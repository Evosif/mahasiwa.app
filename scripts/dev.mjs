// `npm run dev`: nyalakan MongoDB lokal (kalau belum jalan) lalu `next dev`.
// Kalau MONGODB_URI di .env.local menunjuk ke server lain, MongoDB lokal tidak dinyalakan.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { startMongo } from "./start-db.mjs";

const root = path.resolve(import.meta.dirname, "..");

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1");
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });
}

function usesLocalDb() {
  const file = path.join(root, ".env.local");
  const uri = existsSync(file) ? readFileSync(file, "utf8").match(/^\s*MONGODB_URI\s*=\s*(.+)$/m)?.[1] : null;
  return !uri || /127\.0\.0\.1|localhost/.test(uri);
}

let db = null;
if (!usesLocalDb()) {
  console.log("▶ MONGODB_URI bukan lokal, MongoDB lokal tidak dinyalakan.");
} else if (await portOpen(27017)) {
  console.log("▶ MongoDB sudah berjalan di 127.0.0.1:27017.");
} else {
  db = startMongo();
  db.on("exit", (code) => {
    db = null;
    if (code) console.error(`⚠ MongoDB berhenti (kode ${code}).`);
  });
  for (let i = 0; i < 60 && db && !(await portOpen(27017)); i++) await new Promise((r) => setTimeout(r, 250));
}

const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});

// Ctrl+C sampai ke semua proses anak; tunggu Next selesai lalu matikan MongoDB.
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => {});
next.on("exit", (code) => {
  db?.kill();
  process.exit(code ?? 0);
});
