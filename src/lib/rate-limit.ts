import "server-only";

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

/** IP klien (di belakang proxy/hosting biasanya lewat x-forwarded-for). */
export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
