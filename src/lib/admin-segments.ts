import "server-only";
import { Types } from "mongoose";
import { User } from "@/models/User";
import { activeDays, diffDays } from "./admin-stats";
import { internalIds } from "./admin";
import { memo } from "./memo";
import { dayWIB, todayWIB } from "./date";

/**
 * Segmen keterlibatan (siklus hidup) tiap pengguna yang sudah onboarding, berurutan dari prioritas tertinggi.
 * "Aktif" = membuka aplikasi atau mendapat XP pada hari itu (activeDays).
 */
export const SEGMENTS = {
  "tidak-lanjut": { label: "Tidak lanjut", desc: "Daftar ≥ 3 hari lalu, tapi tidak pernah kembali setelah hari pertama", tone: "danger" },
  baru: { label: "Baru", desc: "Mendaftar ≤ 7 hari lalu", tone: "info" },
  rajin: { label: "Rajin", desc: "Aktif ≥ 4 dari 7 hari terakhir", tone: "success" },
  kadang: { label: "Kadang-kadang", desc: "Aktif 1–3 dari 7 hari terakhir", tone: "success" },
  malas: { label: "Mulai malas", desc: "Tidak aktif 7 hari terakhir, terakhir aktif 8–14 hari lalu", tone: "sun" },
  tidur: { label: "Tertidur", desc: "Terakhir aktif 15–30 hari lalu", tone: "sun" },
  berhenti: { label: "Berhenti", desc: "Tidak aktif lebih dari 30 hari", tone: "danger" },
} as const;
export type Segment = keyof typeof SEGMENTS;

export type UserEngagement = { segment: Segment; last?: string; days: number; week: number; prev14: number; now14: number; gapBack: number };

/** Hitung segmen semua pengguna (kecuali akun admin/uji). Di-cache 2 menit karena membaca semua hari aktif. */
export function lifecycle(): Promise<Map<string, UserEngagement>> {
  return memo("admin:lifecycle", 120_000, async () => {
    const today = todayWIB();
    const exclude = await internalIds();
    const [users, active] = await Promise.all([
      User.find({ onboarded: true, _id: { $nin: exclude } }).select("createdAt").lean(),
      activeDays({ exclude }),
    ]);
    const result = new Map<string, UserEngagement>();
    for (const u of users) {
      const id = String(u._id);
      const days = [...(active.byUser.get(id) ?? [])].sort();
      const last = days.at(-1);
      const age = diffDays(dayWIB(u.createdAt), today);
      const within = (from: number, to: number) => days.filter((d) => { const ago = diffDays(d, today); return ago >= from && ago <= to; }).length;
      const week = within(0, 6);
      const since = last ? diffDays(last, today) : Infinity;
      // Jeda terpanjang sebelum kembali aktif minggu ini (≥ 14 = "kembali lagi")
      let gapBack = 0;
      if (week) {
        const recent = days.findIndex((d) => diffDays(d, today) <= 6);
        if (recent > 0) gapBack = diffDays(days[recent - 1], days[recent]);
      }
      const segment: Segment =
        age >= 3 && days.length <= 1 ? "tidak-lanjut"
        : age <= 7 ? "baru"
        : week >= 4 ? "rajin"
        : week >= 1 ? "kadang"
        : since <= 14 ? "malas"
        : since <= 30 ? "tidur"
        : "berhenti";
      result.set(id, { segment, last, days: days.length, week, prev14: within(14, 27), now14: within(0, 13), gapBack });
    }
    return result;
  });
}

/** ID pengguna di satu segmen (untuk filter daftar pengguna). */
export async function segmentIds(segment: Segment): Promise<Types.ObjectId[]> {
  return [...(await lifecycle())].filter(([, e]) => e.segment === segment).map(([id]) => new Types.ObjectId(id));
}
