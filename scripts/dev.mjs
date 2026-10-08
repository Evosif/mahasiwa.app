// `npm run dev`: nyalakan MongoDB lokal (kalau belum jalan) lalu `next dev`.
// Kalau MONGODB_URI di .env.local menunjuk ke server lain, MongoDB lokal tidak dinyalakan.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { startMongo } from "./start-db.mjs";

const root = path.resolve(import.meta.dirname, "..");

/**
 * AUTH_SECRET menandatangani cookie sesi & token penampil Office; tanpa kunci acak yang dirahasiakan,
 * siapa pun bisa memalsukan sesi (lihat src/lib/secret.ts & secret.test.ts). Belum ada di .env.local →
 * buat otomatis sekali saja supaya pengembangan tetap langsung jalan; sudah ada tapi < 32 karakter →
 * minta diperbaiki manual (jangan menimpa nilai yang sengaja dipakai). Mengembalikan isi file terbaru.
 */
export function ensureAuthSecret(dir = root) {
  const file = path.join(dir, ".env.local");
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const found = text.match(/^\s*AUTH_SECRET\s*=\s*(\S*)\s*$/m)?.[1] ?? "";
  if (found.length >= 32) return text;
  if (found) {
    console.error("⚠ AUTH_SECRET di .env.local kurang dari 32 karakter — ganti dengan string acak yang lebih panjang (lihat .env.example).");
    return text;
  }
  const line = `AUTH_SECRET=${randomBytes(32).toString("base64url")}`;
  const content = `${text.replace(/\s*$/, "")}${text.trim() ? "\n" : ""}${line}\n`;
  writeFileSync(file, content); // tulis ulang utuh: isi lama tetap utuh, kunci baru di baris akhir
  console.log("✔ AUTH_SECRET baru dibuat di .env.local (kunci sesi login).");
  return content;
}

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
let stopping = false;
let nextProc = null;
let quickRestarts = 0;

// Nyalakan MongoDB lokal dan pantau: kalau berhenti sendiri (bukan karena `next dev` dimatikan),
// nyalakan ulang — tanpa ini tiap permintaan menggantung 10 detik lalu galat "buffering timed out".
const startWatchedMongo = () => {
  const child = startMongo();
  const startedAt = Date.now();
  child.on("exit", async (code) => {
    if (child !== db) return;
    db = null;
    if (stopping || (nextProc && nextProc.exitCode !== null)) return;
    // Berhenti < 5 detik setelah menyala = mungkin bermasalah; jangan muter tanpa henti.
    if (Date.now() - startedAt < 5000) {
      if (++quickRestarts >= 3) {
        console.error(`⚠ MongoDB terus berhenti sendiri (kode ${code}). Periksa pesan mongod di atas atau jalankan \`npm run db\` di terminal lain.`);
        return;
      }
    } else quickRestarts = 0;
    console.error(`⚠ MongoDB berhenti sendiri (kode ${code}). Menyalakan ulang...`);
    await new Promise((r) => setTimeout(r, 1000));
    startWatchedMongo();
  });
  return child;
};

// Alur utama hanya jalan saat dieksekusi langsung (`npm run dev`); fungsi di atas bisa diimpor untuk uji.
const isMain = import.meta.url === pathToFileURL(process.argv[1] || "").href;
if (isMain) {
  if (!usesLocalDb()) {
    console.log("▶ MONGODB_URI bukan lokal, MongoDB lokal tidak dinyalakan.");
  } else if (await portOpen(27017)) {
    console.log("▶ MongoDB sudah berjalan di 127.0.0.1:27017.");
    // Bukan milik skrip ini (mis. dinyalakan `npm run db` atau instance dev lain). Kalau yang empunya
    // dimatikan, MongoDB ikut mati — pantau portnya dan ambil alih supaya server ini tetap jalan.
    setInterval(async () => {
      if (stopping || db || !(await portOpen(27017))) return;
      db = startWatchedMongo();
    }, 5000).unref?.();
  } else {
    db = startWatchedMongo();
    for (let i = 0; i < 60 && db && !(await portOpen(27017)); i++) await new Promise((r) => setTimeout(r, 250));
  }

  ensureAuthSecret();

  // Bind ke semua interface (default) agar bisa diakses dari perangkat lain di LAN,
  // mis. http://192.168.1.6:3000. Bisa diganti: `npm run dev -- -H 127.0.0.1`.
  const args = process.argv.slice(2);
  if (!args.some((a) => a === "-H" || a === "--hostname" || a.startsWith("-H=") || a.startsWith("--hostname="))) {
    args.unshift("-H", "0.0.0.0");
  }

  nextProc = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", ...args], {
    cwd: root,
    stdio: "inherit",
  });

  // Ctrl+C sampai ke semua proses anak; tunggu Next selesai lalu matikan MongoDB.
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => {});
  nextProc.on("exit", (code) => {
    stopping = true;
    db?.kill();
    process.exit(code ?? 0);
  });
}
