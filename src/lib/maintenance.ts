import "server-only";
import { unlink } from "node:fs/promises";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";
import { Chunk } from "@/models/Chunk";
import { ChatThread } from "@/models/ChatThread";
import { GuestOnboarding, GUEST_TTL_DAYS } from "@/models/GuestOnboarding";
import { todayWIB } from "./date";

/**
 * Pekerjaan AI berjalan lewat `after()` dan ikut hilang saat server dimatikan di tengah jalan (lihat STALE_MS di
 * study.ts). Saat server hidup kembali, materi/prediksi yang tertinggal "processing" pasti sudah tidak dikerjakan
 * siapa pun: tandai jadi galat supaya pengguna bisa langsung klik "Coba lagi" tanpa menunggu batas macet 30 menit.
 * Dijalankan sekali saat server mulai (lewat connectDB) dan sekali tiap hari.
 */
export const STALLED_ERROR = "Proses terhenti di tengah jalan. Klik Coba lagi.";

/** Dihitung "pasti mati" bila tidak ada kemajuan selama ini (`setProgress` memperbarui `updatedAt` tiap tahap). */
const DEAD_MS = 10 * 60_000;

async function sweepStalled() {
  const filter = { status: "processing" as const, updatedAt: { $lt: new Date(Date.now() - DEAD_MS) } };
  const [m, p] = await Promise.all([
    Material.updateMany(filter, { $set: { status: "error", error: STALLED_ERROR }, $unset: { progress: 1 } }),
    ExamPrediction.updateMany(filter, { $set: { status: "error", error: STALLED_ERROR } }),
  ]);
  if (m.modifiedCount || p.modifiedCount) console.log(`[maintenance] ${m.modifiedCount} materi & ${p.modifiedCount} prediksi macet ditandai gagal`);
}

/** Materi yang gagal diproses dan tidak pernah menjadi catatan dihapus setelah tidak dicoba lagi selama ini. */
const FAILED_DAYS = 30;

/**
 * Bersihkan sisa percobaan yang sudah tidak mungkin dipakai: materi berstatus galat lebih dari 30 hari yang tidak
 * pernah menghasilkan catatan (`summary` kosong = prosesnya tidak pernah berhasil) beserta file aslinya di disk, dan
 * prediksi ujian yang gagal lebih dari 30 hari. Materi yang pernah berhasil TIDAK disentuh — milik pengguna tetap utuh;
 * pengguna punya 30 hari penuh untuk "Coba lagi" sebelum datapannya dihapus.
 */
async function cleanupFailedUploads() {
  const cutoff = new Date(Date.now() - FAILED_DAYS * 86_400_000);
  const dead = await Material.collection
    .find(
      { status: "error", summary: { $in: ["", null] }, createdAt: { $lt: cutoff } },
      { projection: { filePath: 1, files: 1 } },
    )
    .toArray();
  if (dead.length) {
    const ids = dead.map((d) => d._id);
    const paths = new Set(
      dead
        .flatMap((d) => [d.filePath, ...((d.files ?? []) as { path?: string }[]).map((f) => f.path)])
        .filter((p): p is string => typeof p === "string" && !!p),
    );
    await Promise.all([
      Chunk.deleteMany({ materialId: { $in: ids } }),
      ChatThread.deleteMany({ materialId: { $in: ids } }),
      Material.deleteMany({ _id: { $in: ids } }),
    ]);
    await Promise.all([...paths].map((p) => unlink(p).catch(() => {})));
    console.log(`[maintenance] ${dead.length} materi gagal lama dihapus`);
  }
  // Prediksi ujian tidak punya file; teks soal lamanya ikut dihapus setelah lama tidak dicoba lagi.
  const gone = await ExamPrediction.deleteMany({ status: "error", createdAt: { $lt: cutoff } });
  if (gone.deletedCount) console.log(`[maintenance] ${gone.deletedCount} prediksi gagal lama dihapus`);
}

let started = false;

/**
 * Retensi catatan kenalan tamu pernah 1 tahun; sejak 2026-10-08 jadi 90 hari. Mongo menolak `createIndex` dengan
 * opsi berbeda pada indeks bernama sama, jadi indeks TTL lama ditukar manual sekali di sini (aman diulang).
 */
async function ensureGuestTtl() {
  const want = GUEST_TTL_DAYS * 24 * 3600;
  const indexes = await GuestOnboarding.collection.indexes().catch(() => [] as { name?: string; expireAfterSeconds?: number }[]);
  const ttl = indexes.find((i) => i.name === "lastAt_1");
  if (ttl && ttl.expireAfterSeconds !== want) {
    await GuestOnboarding.collection.dropIndex("lastAt_1");
    await GuestOnboarding.collection.createIndex({ lastAt: 1 }, { expireAfterSeconds: want, partialFilterExpression: { linked: false } });
    console.log(`[maintenance] indeks TTL catatan tamu ditukar ke ${GUEST_TTL_DAYS} hari`);
  }
}

/**
 * Dijalankan sekali per proses server (dari connectDB): sapuan awal, lalu pengingat tiap pergantian hari WIB.
 * Semua fungsinya aman dijalankan berulang. Tidak jalan saat `next build` (yang tidak melayani permintaan).
 */
export function startMaintenance() {
  if (started || process.env.NEXT_PHASE === "phase-production-build") return;
  started = true;
  let day = todayWIB();
  const run = () => sweepStalled().then(cleanupFailedUploads).then(ensureGuestTtl).catch((err) => console.error("[maintenance]", err));
  run();
  const timer = setInterval(() => {
    const now = todayWIB();
    if (now === day) return;
    day = now;
    run();
  }, 6 * 3600_000);
  timer.unref?.();
}
