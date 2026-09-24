// Mengunduh MongoDB Community (portable, tanpa install/admin) ke ./.local — khusus Windows.
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const VERSION = "8.0.32";
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, ".local");

if (process.platform !== "win32") {
  console.log("Di macOS/Linux, install MongoDB lewat package manager (brew/apt) atau Docker.");
  process.exit(0);
}
if (existsSync(dir) && readdirSync(dir).some((n) => existsSync(path.join(dir, n, "bin", "mongod.exe")))) {
  console.log("MongoDB portable sudah ada di .local");
  process.exit(0);
}
mkdirSync(dir, { recursive: true });
const zip = path.join(dir, "mongodb.zip");
const url = `https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-${VERSION}.zip`;
console.log(`Mengunduh ${url} (±800 MB)…`);
execSync(`curl.exe -L --fail -o "${zip}" ${url}`, { stdio: "inherit" });
console.log("Mengekstrak…");
execSync(`tar -xf "${zip}" -C "${dir}"`, { stdio: "inherit" });
rmSync(zip);
console.log("Selesai. Jalankan `npm run db`.");
