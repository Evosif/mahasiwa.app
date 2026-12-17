import "server-only";
import { createHash } from "node:crypto";

/** Kunci bucket untuk input pengguna (mis. email): di-hash supaya ukuran memori tetap pendek & tidak bisa dibanjiri string panjang. */
export function rateLimitKey(value: string) {
  return createHash("sha256").update(value.trim().toLowerCase().slice(0, 512)).digest("hex").slice(0, 40);
}

/**
 * Pembatas permintaan sederhana di memori server (cukup untuk satu instance server).
 * Mencegah spam login/daftar dan pemakaian AI berlebihan yang menghabiskan kuota API.
 */
type Bucket = { hits: number[] };
const g = globalThis as unknown as { _mhsRate?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = g._mhsRate ?? (g._mhsRate = new Map<string, Bucket>());

/** true = boleh lanjut; false = sudah melewati `limit` permintaan dalam `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  const allowed = bucket.hits.length < limit;
  if (allowed) bucket.hits.push(now);
  buckets.set(key, bucket);
  // Bersihkan bucket yang sudah tidak aktif sehari supaya memori tidak terus bertambah.
  if (buckets.size > 5000) for (const [k, b] of buckets) if (!b.hits.some((t) => now - t < 24 * 3600_000)) buckets.delete(k);
  return allowed;
}

/**
 * IP klien untuk pembatas permintaan. Header `x-forwarded-for`/`x-real-ip` TIDAK dipercaya begitu saja:
 * nilainya bisa disisipkan klien untuk mengakali batas per-IP (login/daftar/lupa sandi) — dibuktikan
 * scripts/pentest/exploit-xff-bypass.mjs. Header hanya dibaca bila aplikasi memang berjalan di belakang
 * proksi tepercaya (`TRUSTED_PROXY=1`, produksi), dan `x-forwarded-for` diambil entri TERAKHIRNYA —
 * proksi menambahkan IP asli di belakang, entri pertama bisa dipalsukan klien. Tanpa proksi semua
 * permintaan dihitung sebagai satu klien ("local"); batas per email tetap bekerja.
 */
export function clientIp(req: Request) {
  if (process.env.TRUSTED_PROXY !== "1") return "local";
  const last = req.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .pop();
  return last || req.headers.get("x-real-ip")?.trim() || "local";
}
