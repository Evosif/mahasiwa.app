// Menjalankan MongoDB lokal dengan data di ./data/db.
// Memakai mongod portable di ./.local (hasil `npm run setup:db`) atau mongod dari PATH.
// Dipakai langsung (`npm run db`) atau diimpor oleh scripts/dev.mjs (`npm run dev`).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const exe = process.platform === "win32" ? "mongod.exe" : "mongod";

function findLocal() {
  const dir = path.join(root, ".local");
  if (!existsSync(dir)) return null;
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name, "bin", exe);
    if (existsSync(p)) return p;
  }
  return null;
}

export function startMongo() {
  const mongod = findLocal() ?? "mongod";
  const dbPath = path.join(root, "data", "db");
  mkdirSync(dbPath, { recursive: true });

  console.log(`▶ MongoDB: ${mongod}\n▶ Data   : ${dbPath}\n`);
  const child = spawn(mongod, ["--dbpath", dbPath, "--bind_ip", "127.0.0.1", "--port", "27017", "--quiet"], {
    stdio: ["ignore", "ignore", "inherit"],
  });
  child.on("error", (err) => {
    console.error("Gagal menjalankan mongod. Jalankan `npm run setup:db` dulu atau install MongoDB.\n", err.message);
  });
  return child;
}

if (import.meta.main) {
  const child = startMongo();
  child.on("error", () => process.exit(1));
  child.on("exit", (code) => process.exit(code ?? 0));
  console.log("MongoDB berjalan di mongodb://127.0.0.1:27017 (Ctrl+C untuk berhenti)");
}
