import mongoose from "mongoose";
import { startMaintenance } from "./maintenance";

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/mahasiswa_app";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { _mongoose?: Cache };
const cache: Cache = g._mongoose ?? (g._mongoose = { conn: null, promise: null });

export async function connectDB() {
  // readyState 0 = terputus total (mis. server dinyalakan saat MongoDB belum jalan, atau koneksi ditutup):
  // sambung ulang, jangan pakai koneksi lama yang membuat setiap query menunggu lalu gagal "buffering timed out".
  if (cache.conn && mongoose.connection.readyState !== 0) return cache.conn;
  if (cache.conn) {
    cache.conn = null;
    cache.promise = null;
  }
  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  // Koneksi pertama = server baru hidup: sapu proses AI yang mati saat server dimatikan (src/lib/maintenance.ts)
  startMaintenance();
  return cache.conn;
}
