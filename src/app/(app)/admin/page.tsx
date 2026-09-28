import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { todayWIB } from "@/lib/xp";
import { PageHeader } from "@/components/ui";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Activity } from "@/models/Activity";
import { QuizAttempt } from "@/models/Quiz";
import { Report } from "@/models/Report";
import { Material } from "@/models/Material";

export const metadata = { title: "Statistik" };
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
  { label: "Cari di catatan", open: "buka:cari" },
  { label: "Ubah dengan AI (seleksi)", use: "ubah-seleksi", useLabel: "bagian diubah" },
  { label: "Revisi bab dengan AI", use: "revisi-bab", useLabel: "bab direvisi" },
  { label: "Unggah materi", use: "unggah", useLabel: "materi" },
  { label: "Laporan kesalahan", use: "lapor", useLabel: "laporan" },
];

const CATEGORY: Record<string, string> = { "salah-fakta": "Salah fakta", membingungkan: "Membingungkan", "kurang-lengkap": "Kurang lengkap", lainnya: "Lainnya" };

/** Tanggal WIB (YYYY-MM-DD) dari Date, dan selisih hari antar-tanggal. */
const dayOf = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
/** Waktu n hari yang lalu. */
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");

/**
 * Statistik untuk pemilik (tanpa layanan luar): pengguna aktif, retensi hari ke-1/ke-7, fitur yang dibuka vs dipakai,
 * perkembangan nilai kuis, dan laporan kesalahan terbaru. Akses: email di ADMIN_EMAILS (di pengembangan lokal tanpa
 * ADMIN_EMAILS, semua akun yang masuk boleh melihat).
 */
export default async function AdminPage() {
  const user = await requireUser();
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const allowed = admins.length ? admins.includes(user.email.toLowerCase()) : process.env.NODE_ENV !== "production";
  if (!allowed) notFound();

  const since7 = todayWIB(6);
  const [totalUsers, newUsers, activeToday, active7, usage, cohort, quizPairs, reports, firstEvent] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: daysAgo(7) } }),
    Event.distinct("userId", { name: "kunjungan", day: todayWIB() }),
    Event.distinct("userId", { name: "kunjungan", day: { $gte: since7 } }),
    Event.aggregate<{ _id: string; users: number; total: number }>([
      { $match: { day: { $gte: since7 } } },
      { $group: { _id: "$name", users: { $addToSet: "$userId" }, total: { $sum: "$count" } } },
      { $project: { users: { $size: "$users" }, total: 1 } },
    ]),
    User.find({ createdAt: { $gte: daysAgo(60), $lte: daysAgo(2) } }).select("_id createdAt").lean(),
    QuizAttempt.aggregate<{ first: number; last: number }>([
      { $match: { total: { $gt: 0 } } },
      { $sort: { createdAt: 1 } },
      { $group: { _id: { quizId: "$quizId", userId: "$userId" }, first: { $first: { $divide: ["$score", "$total"] } }, last: { $last: { $divide: ["$score", "$total"] } }, n: { $sum: 1 } } },
      { $match: { n: { $gte: 2 } } },
      { $project: { first: 1, last: 1 } },
    ]),
    Report.find().sort({ createdAt: -1 }).limit(30).lean(),
    Event.findOne().sort({ day: 1 }).select("day").lean(),
  ]);

  // Retensi: hari aktif = kunjungan tercatat ∪ hari dapat XP (data lama sebelum pencatatan kunjungan)
  const ids = cohort.map((u) => u._id);
  const [visits, activities] = await Promise.all([
    Event.find({ userId: { $in: ids }, name: "kunjungan" }).select("userId day").lean(),
    Activity.find({ userId: { $in: ids } }).select("userId date").lean(),
  ]);
  const days = new Map<string, Set<string>>();
  for (const v of visits) (days.get(String(v.userId)) ?? days.set(String(v.userId), new Set()).get(String(v.userId))!).add(v.day);
  for (const a of activities) (days.get(String(a.userId)) ?? days.set(String(a.userId), new Set()).get(String(a.userId))!).add(a.date);
  let d1 = 0;
  let d7 = 0;
  let d7Base = 0;
  for (const u of cohort) {
    const start = dayOf(new Date(u.createdAt));
    const active = [...(days.get(String(u._id)) ?? [])].map((d) => diffDays(start, d));
    if (active.includes(1)) d1++;
    if (diffDays(start, todayWIB()) >= 8) {
      d7Base++;
      if (active.some((x) => x >= 6 && x <= 8)) d7++;
    }
  }

  const byName = new Map(usage.map((u) => [u._id, u]));
  const improved = quizPairs.filter((q) => q.last > q.first).length;
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) : 0);
  const titles = new Map(
    (await Material.find({ _id: { $in: reports.map((r) => r.materialId) } }).select("title").lean()).map((m) => [String(m._id), m.title]),
  );

  const stats = [
    { label: "Total pengguna", value: totalUsers },
    { label: "Baru (7 hari)", value: newUsers },
    { label: "Aktif hari ini", value: activeToday.length },
    { label: "Aktif (7 hari)", value: active7.length },
  ];
  const box = "rounded-3xl border-2 border-line bg-card p-4 sm:p-5";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Statistik"
        description={`Hanya untuk pemilik. Dipakai untuk memutuskan fitur mana yang diperbaiki, dihapus, atau ditambah.${firstEvent ? ` Pencatatan dimulai ${firstEvent.day}.` : ""}`}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={box}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <section className={box} aria-labelledby="retensi">
        <h2 id="retensi" className="text-lg font-bold">Kembali belajar</h2>
        <p className="mt-0.5 text-sm text-muted">Pengguna yang mendaftar 2–60 hari lalu: berapa yang kembali esok harinya dan sekitar seminggu kemudian.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-raised/60 p-4">
            <p className="text-sm text-muted">Hari ke-1</p>
            <p className="text-2xl font-bold">{pct(d1, cohort.length)}</p>
            <p className="text-xs text-muted">
              {d1} dari {cohort.length} pengguna
            </p>
          </div>
          <div className="rounded-2xl bg-raised/60 p-4">
            <p className="text-sm text-muted">Hari ke-7 (±1)</p>
            <p className="text-2xl font-bold">{pct(d7, d7Base)}</p>
            <p className="text-xs text-muted">
              {d7} dari {d7Base} pengguna
            </p>
          </div>
        </div>
      </section>

      <section className={box} aria-labelledby="fitur">
        <h2 id="fitur" className="text-lg font-bold">Fitur (7 hari terakhir)</h2>
        <p className="mt-0.5 text-sm text-muted">Dibuka vs benar-benar dipakai. Banyak dibuka tapi jarang dipakai = perlu diperbaiki; jarang disentuh = kandidat dihapus.</p>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.05em] text-muted">
              <tr className="border-b-2 border-line">
                <th className="py-2 pr-3 font-semibold">Fitur</th>
                <th className="py-2 pr-3 font-semibold">Dibuka (orang / kali)</th>
                <th className="py-2 pr-3 font-semibold">Dipakai (orang / kali)</th>
                <th className="py-2 font-semibold">Jadi dipakai</th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((f) => {
                const o = f.open ? byName.get(f.open) : undefined;
                const u = f.use ? byName.get(f.use) : undefined;
                return (
                  <tr key={f.label} className="border-b border-line last:border-0">
                    <td className="py-2.5 pr-3 font-semibold">{f.label}</td>
                    <td className="py-2.5 pr-3 tabular-nums text-muted">{f.open ? `${o?.users ?? 0} / ${o?.total ?? 0}` : "–"}</td>
                    <td className="py-2.5 pr-3 tabular-nums text-muted">
                      {f.use ? `${u?.users ?? 0} / ${u?.total ?? 0}` : "–"}
                      {f.useLabel && <span className="ml-1 text-xs">{f.useLabel}</span>}
                    </td>
                    <td className="py-2.5 tabular-nums">{f.open && f.use ? pct(u?.users ?? 0, o?.users ?? 0) : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={box} aria-labelledby="kuis">
        <h2 id="kuis" className="text-lg font-bold">Apakah nilai kuis naik?</h2>
        {quizPairs.length ? (
          <p className="mt-1.5 text-[15px] leading-relaxed">
            Dari <b>{quizPairs.length}</b> kuis yang dikerjakan ulang, nilai rata-rata percobaan pertama <b>{avg(quizPairs.map((q) => q.first))}</b> →
            percobaan terakhir <b>{avg(quizPairs.map((q) => q.last))}</b>. <b>{pct(improved, quizPairs.length)}</b> nilainya naik.
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-muted">Belum ada kuis yang dikerjakan lebih dari sekali.</p>
        )}
      </section>

      <section className={box} aria-labelledby="laporan">
        <h2 id="laporan" className="text-lg font-bold">Laporan kesalahan terbaru</h2>
        {reports.length === 0 ? (
          <p className="mt-1.5 text-sm text-muted">Belum ada laporan.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {reports.map((r) => (
              <li key={String(r._id)} className="rounded-2xl bg-raised/60 p-3.5">
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 font-semibold text-danger">{CATEGORY[r.category ?? ""] ?? r.category}</span>
                  <span>
                    {r.kind === "soal" ? `Soal ${(r.ref ?? 0) + 1}` : `Bab ${(r.ref ?? 0) + 1}`} · {titles.get(String(r.materialId)) ?? "(materi dihapus)"}
                  </span>
                  {r.fixRequested && <span className="font-semibold text-success">minta diperbaiki AI</span>}
                  <span className="ml-auto">{new Date(r.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" })}</span>
                </p>
                {r.message && <p className="mt-1.5 text-sm leading-relaxed [overflow-wrap:anywhere]">{r.message}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
