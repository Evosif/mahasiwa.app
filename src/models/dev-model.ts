import mongoose, { type Schema } from "mongoose";

/** Ringkasan bentuk schema (nama field + tipe) untuk membandingkan schema lama dan baru. */
const shape = (schema: Schema) =>
  Object.entries(schema.paths)
    // `__v` (versionKey) baru ditambahkan Mongoose saat model di-compile, jadi jangan dihitung sebagai perubahan schema.
    .filter(([k]) => k !== schema.options.versionKey)
    .map(([k, p]) => `${k}:${p.instance}`)
    .sort()
    .join("|");

/**
 * Pengembangan: model di cache Mongoose memakai schema lama setelah file model diubah. Ganti model HANYA bila bentuk
 * schema-nya berubah. Dulu model selalu dihapus tiap file dievaluasi, padahal file model dievaluasi lebih dari sekali
 * (bundle halaman & bundle API terpisah): penghapusan kedua melepas koleksi milik salinan pertama dari koneksi, sehingga
 * semua query halaman menunggu terus ("users.findOne() buffering timed out") bila server dinyalakan sebelum MongoDB siap.
 */
export function replaceChangedModel(name: string, schema: Schema) {
  if (process.env.NODE_ENV === "production") return;
  const old = mongoose.models[name];
  if (old && shape(old.schema) !== shape(schema)) mongoose.deleteModel(name);
}
