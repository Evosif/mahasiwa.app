import Link from "next/link";
import { internalIds, requireAdmin } from "@/lib/admin";
import { parseRange, pct } from "@/lib/admin-stats";
import { cn, formatNumber } from "@/lib/utils";
import { startOfDayWIB, todayWIB } from "@/lib/date";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Activity } from "@/models/Activity";
import { QuizAttempt } from "@/models/Quiz";
import { AdminHeader, Empty, Kpi, KpiRow, RangePicker, Section, Table, withRange } from "../ui";

export const metadata = { title: "Admin · Pemakaian Fitur" };
export const dynamic = "force-dynamic";

/** Fitur: kejadian "dibuka" dan "dipakai" (lihat track() di src/lib/track.ts). */
const FEATURES: { label: string; open?: string; use?: string; useLabel?: string }[] = [
  { label: "Bab", open: "buka:bab", use: "bab-selesai", useLabel: "selesai dibaca" },
  { label: "Kuis", open: "buka:kuis", use: "kuis-selesai", useLabel: "dikerjakan" },
  { label: "Flashcards", open: "buka:flashcard", use: "ulang-kartu", useLabel: "kartu diulang" },
  { label: "Latihan Soal Ujian", open: "buka:prediksi", use: "jawab-soal", useLabel: "jawaban dinilai" },
  { label: "Jelaskan dengan kata-katamu", use: "jelaskan", useLabel: "penjelasan dinilai" },
  { label: "Mind Map", open: "buka:mindmap", use: "mindmap", useLabel: "peta dibuat" },
  { label: "Istilah", open: "buka:istilah", use: "pahami-istilah", useLabel: "dipahami lebih dalam" },
  { label: "Chat", open: "buka:chat", use: "chat", useLabel: "pesan" },
  { label: "Ringkasan Kilat", open: "buka:ringkasan", use: "ringkasan-kilat", useLabel: "dibuat/dibuka" },
  { label: "Dokumen", open: "buka:dokumen" },
  { label: "Cari di catatan", open: "buka:cari" },
  { label: "Ubah dengan AI (seleksi)", use: "ubah-seleksi", useLabel: "bagian diubah" },
  { label: "Revisi bab dengan AI", use: "revisi-bab", useLabel: "bab direvisi" },
  { label: "Unggah materi", use: "unggah", useLabel: "materi" },
  { label: "Laporan kesalahan", use: "lapor", useLabel: "laporan" },
];

/** Fitur yang dibuka vs dipakai, siapa yang paling rajin, dan apakah nilai kuis membaik. */
export default async function FeaturesPage({ searchParams }: { searchParams: Promise<{ rentang?: string }> }) {
  await requireAdmin();
  const range = parseRange((await searchParams).rentang);
  const start = todayWIB(range - 1);
  const startDate = startOfDayWIB(start);
  const byReal = { userId: { $nin: await internalIds() } }; // tanpa akun admin & uji

  const [usage, top, quizPairs, quizScore] = await Promise.all([
    Event.aggregate<{ _id: string; users: number; total: number }>([
      { $match: { ...byReal, day: { $gte: start } } },
      { $group: { _id: "$name", users: { $addToSet: "$userId" }, total: { $sum: "$count" } } },
      { $project: { users: { $size: "$users" }, total: 1 } },
    ]),
    Activity.aggregate<{ _id: unknown; xp: number; days: number }>([
      { $match: { ...byReal, date: { $gte: start }, xp: { $gt: 0 } } },
      { $group: { _id: "$userId", xp: { $sum: "$xp" }, days: { $sum: 1 } } },
      { $sort: { xp: -1 } },
      { $limit: 10 },
    ]),
    QuizAttempt.aggregate<{ first: number; last: number }>([
      { $match: { ...byReal, total: { $gt: 0 } } },
      { $sort: { createdAt: 1 } },
      { $group: { _id: { quizId: "$quizId", userId: "$userId" }, first: { $first: { $divide: ["$score", "$total"] } }, last: { $last: { $divide: ["$score", "$total"] } }, n: { $sum: 1 } } },
      { $match: { n: { $gte: 2 } } },
      { $project: { first: 1, last: 1 } },
    ]),
    QuizAttempt.aggregate<{ n: number; avg: number }>([
      { $match: { ...byReal, createdAt: { $gte: startDate }, total: { $gt: 0 } } },
      { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: { $divide: ["$score", "$total"] } } } },
    ]),
  ]);

  const byName = new Map(usage.map((u) => [u._id, u]));
  const visitors = byName.get("kunjungan")?.users ?? 0;
  const names = new Map((await User.find({ _id: { $in: top.map((t) => t._id) } }).select("name avatarAt").lean()).map((u) => [String(u._id), u]));
  const improved = quizPairs.filter((q) => q.last > q.first).length;
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) : 0);
  const score = quizScore[0];
  // Fitur dengan jangkauan tertinggi (selain kunjungan) untuk ubin angka
  const rows = FEATURES.map((f) => {
    const o = f.open ? byName.get(f.open) : undefined;
    const u = f.use ? byName.get(f.use) : undefined;
    return { ...f, o, u, conversion: f.open && f.use ? pct(u?.users ?? 0, o?.users ?? 0) : null, reach: pct(Math.max(o?.users ?? 0, u?.users ?? 0), visitors) };
  });
  const favorite = [...rows].sort((a, b) => b.reach - a.reach)[0];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Pemakaian Fitur" desc="Fitur mana yang dipakai, mana yang hanya dibuka, dan apakah belajarnya berhasil.">
        <RangePicker range={range} href={withRange("/admin/fitur")} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Pengunjung" value={visitors} sub={`${range} hari terakhir`} />
        <Kpi label="Fitur paling luas dipakai" value={<span className="text-lg">{favorite && favorite.reach ? favorite.label : "–"}</span>} sub={favorite?.reach ? `${favorite.reach}% pengunjung` : undefined} />
        <Kpi label="Kuis dikerjakan" value={score?.n ?? 0} sub={score ? `rata-rata nilai ${Math.round(score.avg * 100)}` : "belum ada"} />
        <Kpi label="Kuis diulang, nilainya naik" value={quizPairs.length ? `${pct(improved, quizPairs.length)}%` : "–"} sub={quizPairs.length ? `${avg(quizPairs.map((q) => q.first))} → ${avg(quizPairs.map((q) => q.last))} (${formatNumber(quizPairs.length)} kuis)` : "belum ada kuis diulang"} />
      </KpiRow>

      <Section id="fitur" title="Dibuka vs dipakai" desc="Banyak dibuka tapi jarang dipakai = alurnya perlu diperbaiki. Jarang disentuh = kandidat disederhanakan atau dihapus.">
        <Table head={["Fitur", "Dibuka (orang / kali)", "Dipakai (orang / kali)", "Jadi dipakai", "Jangkauan"]} minWidth={720}>
          {rows.map((f) => (
            <tr key={f.label}>
              <td className="font-semibold">{f.label}</td>
              <td className="tabular-nums text-muted">{f.open ? `${formatNumber(f.o?.users ?? 0)} / ${formatNumber(f.o?.total ?? 0)}` : "–"}</td>
              <td className="tabular-nums text-muted">
                {f.use ? `${formatNumber(f.u?.users ?? 0)} / ${formatNumber(f.u?.total ?? 0)}` : "–"}
                {f.useLabel && <span className="ml-1 text-xs">{f.useLabel}</span>}
              </td>
              <td className="tabular-nums">{f.conversion === null ? "–" : `${f.conversion}%`}</td>
              <td>
                {/* Jangkauan = % pengunjung yang menyentuh fitur ini */}
                <div className="flex items-center gap-2">
                  <span className="h-2 w-20 shrink-0 rounded-[4px] bg-raised">
                    <span className="block h-full rounded-[4px] bg-primary" style={{ width: `${f.reach}%` }} />
                  </span>
                  <span className="text-xs tabular-nums text-muted">{f.reach}%</span>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section id="teraktif" title="Paling rajin belajar" desc={`Berdasarkan XP ${range} hari terakhir.`}>
        {top.length === 0 ? (
          <Empty>Belum ada aktivitas.</Empty>
        ) : (
          <Table head={["#", "Pengguna", "XP", "Hari aktif"]} minWidth={420}>
            {top.map((t, i) => {
              const id = String(t._id);
              const u = names.get(id);
              return (
                <tr key={id}>
                  <td className="w-8 font-semibold tabular-nums text-muted">{i + 1}</td>
                  <td>
                    <Link href={`/admin/pengguna/${id}`} className="flex items-center gap-2.5 font-semibold hover:text-primary">
                      <Avatar id={id} name={u?.name ?? "?"} v={u?.avatarAt} className={cn("size-8 text-xs", avatarTone(id))} />
                      <span className="truncate">{u?.name ?? "(akun dihapus)"}</span>
                    </Link>
                  </td>
                  <td className="tabular-nums">{formatNumber(t.xp)}</td>
                  <td className="tabular-nums text-muted">{t.days}</td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>
    </div>
  );
}
