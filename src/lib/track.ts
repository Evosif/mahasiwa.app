import "server-only";
import { Types } from "mongoose";
import { Event } from "@/models/Event";
import { todayWIB } from "./date";

/**
 * Catat satu kejadian pemakaian (dijumlah per pengguna per hari). Tidak ditunggu dan tidak pernah menggagalkan
 * permintaan: pengukuran hanya pelengkap. Nama: "kunjungan", "buka:<bagian>", atau aksi seperti "kuis-selesai".
 */
export function track(userId: string | Types.ObjectId, name: string) {
  Event.updateOne(
    { userId: new Types.ObjectId(String(userId)), name, day: todayWIB() },
    { $inc: { count: 1 }, $set: { lastAt: new Date() } },
    { upsert: true },
  ).catch(() => {});
}
