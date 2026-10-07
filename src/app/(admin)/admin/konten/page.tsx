import Link from "next/link";
import { internalIds, requireAdmin } from "@/lib/admin";
import { AI_EVENTS, AI_FEATURES, ago, lastDays, minutesAgo, parseRange, pct, series, shortDate } from "@/lib/admin-stats";
import { dayWIB, startOfDayWIB } from "@/lib/date";
import { cn, formatNumber } from "@/lib/utils";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Material } from "@/models/Material";
import { ExamPrediction } from "@/models/ExamPrediction";
import { ChatThread } from "@/models/ChatThread";
import { Event } from "@/models/Event";
import { AiUsage } from "@/models/AiUsage";
import { TrendChart } from "../charts";
import { AdminHeader, Empty, HBars, Kpi, KpiRow, Pill, RangePicker, Section, Table, withRange } from "../ui";

export const metadata = { title: "Admin · Konten & AI" };
export const dynamic = "force-dynamic";

/** Jenis sumber materi dari file pertama / YouTube / teks tempelan. */
function sourceOf(m: { mimeType?: string | null; fileName?: string | null; youtube?: { videoId?: string | null } | null }) {
  if (m.youtube?.videoId) return "YouTube";
  const t = m.mimeType ?? "";
  if (!t && !m.fileName) return "Teks tempelan";
  if (t.includes("pdf")) return "PDF";
  if (t.includes("wordprocessingml") || t.includes("msword")) return "Word (DOCX)";
  if (t.includes("presentationml") || t.includes("powerpoint")) return "PowerPoint (PPTX)";
  if (t.startsWith("image/")) return "Foto";
  if (t.startsWith("audio/")) return "Rekaman audio";
  if (t.startsWith("text/")) return "File teks";
  return "Lainnya";
}

const MODES: Record<string, string> = { kilat: "Kilat", standar: "Standar", lengkap: "Lengkap" };
const AI_NAMES = AI_EVENTS.map(([n]) => n);

/** Materi (sumber, status, gagal/macet) dan pemakaian AI (per fitur, per hari, pemakai terberat). */
export default async function ContentPage({ searchParams }: { searchParams: Promise<{ rentang?: string }> }) {
  await requireAdmin();
  const range = parseRange((await searchParams).rentang);
  const days = lastDays(range);
  const prevDays = lastDays(range * 2).slice(0, range);
  const start = days[0];
  const startDate = startOfDayWIB(start);
  const stuckBefore = minutesAgo(30);
  const byReal = { userId: { $nin: await internalIds() } }; // tanpa akun admin & uji

  const [materials, chapters, failed, predictions, threads, aiUsage, aiDaily, heavy, tokens] = await Promise.all([
    Material.find(byReal).select("mimeType fileName youtube.videoId noteSettings.mode subject status createdAt share.token share.views").lean(),
    Material.aggregate<{ avg: number }>([
      { $match: { ...byReal, status: "ready" } },
      { $project: { n: { $size: { $regexFindAll: { input: { $ifNull: ["$summary", ""] }, regex: /^## /m } } } } },
      { $group: { _id: null, avg: { $avg: "$n" } } },
    ]),
    Material.find({ ...byReal, $or: [{ status: "error" }, { status: "processing", updatedAt: { $lt: stuckBefore } }] }).sort({ updatedAt: -1 }).limit(15).select("title error status userId updatedAt").lean(),
    ExamPrediction.aggregate<{ _id: string; n: number }>([{ $match: byReal }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    ChatThread.countDocuments({ ...byReal, kind: "tutor", createdAt: { $gte: startDate } }),
    Event.aggregate<{ _id: string; users: number; total: number }>([
      { $match: { ...byReal, day: { $gte: start }, name: { $in: AI_NAMES } } },
      { $group: { _id: "$name", users: { $addToSet: "$userId" }, total: { $sum: "$count" } } },
      { $project: { users: { $size: "$users" }, total: 1 } },
    ]),
    Event.aggregate<{ _id: string; n: number }>([{ $match: { ...byReal, day: { $gte: prevDays[0] }, name: { $in: AI_NAMES } } }, { $group: { _id: "$day", n: { $sum: "$count" } } }]),
    Event.aggregate<{ _id: unknown; n: number }>([
      { $match: { ...byReal, day: { $gte: start }, name: { $in: AI_NAMES } } },
      { $group: { _id: "$userId", n: { $sum: "$count" } } },
      { $sort: { n: -1 } },
      { $limit: 8 },
    ]),
    // Pemakaian token AI per fitur (dari respons penyedia; chat stream berupa taksiran). Tidak per pengguna,
    // jadi akun admin & uji tidak bisa dikecualikan.
    AiUsage.aggregate<{ _id: string; calls: number; tkIn: number; tkOut: number }>([
      { $match: { day: { $gte: start } } },
      { $group: { _id: "$feature", calls: { $sum: "$calls" }, tkIn: { $sum: "$tokensIn" }, tkOut: { $sum: "$tokensOut" } } },
    ]),
  ]);

  const inRange = materials.filter((m) => m.createdAt >= startDate);
  const status: Record<string, number> = { ready: 0, processing: 0, error: 0 };
  for (const m of materials) status[m.status ?? "processing"] = (status[m.status ?? "processing"] ?? 0) + 1;
  const tally = (list: string[]) => {
    const map = new Map<string, number>();
    for (const x of list) map.set(x, (map.get(x) ?? 0) + 1);
    return [...map].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  };
  const sources = tally(inRange.map(sourceOf));
  const modes = tally(inRange.map((m) => MODES[m.noteSettings?.mode ?? ""] ?? "Standar (bawaan)"));
  // Mata kuliah: bandingkan tanpa beda huruf besar/kecil, tampilkan ejaan yang paling sering
  const subjects = new Map<string, { label: string; value: number }>();
  for (const m of materials) {
    const s = (m.subject ?? "").trim();
    if (!s) continue;
    const cur = subjects.get(s.toLowerCase()) ?? { label: s, value: 0 };
    cur.value++;
    subjects.set(s.toLowerCase(), cur);
  }
  const topSubjects = [...subjects.values()].sort((a, b) => b.value - a.value).slice(0, 10);
  const shared = materials.filter((m) => m.share?.token);
  const views = shared.reduce((sum, m) => sum + (m.share?.views ?? 0), 0);
  const predictionStatus = new Map(predictions.map((p) => [p._id, p.n]));
  const aiByName = new Map(aiUsage.map((a) => [a._id, a]));
  const aiTotal = aiUsage.reduce((sum, a) => sum + a.total, 0);
  const aiDays = new Map(aiDaily.map((a) => [a._id, a.n]));
  const aiPrev = series(prevDays, aiDays).reduce((a, b) => a + b, 0);
  const tokensBy = new Map(tokens.map((t) => [t._id, t]));
  const tokensTotal = tokens.reduce((sum, t) => sum + t.tkIn + t.tkOut, 0);

  const people = new Map(
    (await User.find({ _id: { $in: [...failed.map((f) => f.userId), ...heavy.map((h) => h._id)] } }).select("name avatarAt").lean()).map((u) => [String(u._id), u]),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Konten & AI" desc="Materi yang diunggah, yang gagal diproses, dan beban AI per fitur.">
        <RangePicker range={range} href={withRange("/admin/konten")} />
      </AdminHeader>

      <KpiRow>
        <Kpi label="Total materi" value={materials.length} sub={`${formatNumber(inRange.length)} baru dalam ${range} hari`} />
        <Kpi label="Berhasil diproses" value={`${pct(status.ready, materials.length)}%`} sub={`${formatNumber(status.error)} gagal · ${formatNumber(status.processing)} diproses`} />
        <Kpi label="Permintaan AI" value={aiTotal} sub={`${range} hari (perkiraan)`} delta={aiPrev ? Math.round(((aiTotal - aiPrev) / aiPrev) * 100) : undefined} trend={series(days, aiDays)} />
        <Kpi label="Token AI" value={formatNumber(tokensTotal)} sub={`${range} hari · input + output`} />
        <Kpi label="Rata-rata bab per materi" value={chapters[0] ? formatNumber(Math.round(chapters[0].avg * 10) / 10) : "–"} />
        <Kpi label="Prediksi soal ujian" value={[...predictionStatus.values()].reduce((a, b) => a + b, 0)} sub={`${formatNumber(predictionStatus.get("error") ?? 0)} gagal`} />
        <Kpi label="Percakapan Chat AI baru" value={threads} sub={`${range} hari`} />
        <Kpi label="Materi dibagikan" value={shared.length} sub={`${formatNumber(views)} kali dilihat`} />
        <Kpi label="Mata kuliah berbeda" value={subjects.size} />
      </KpiRow>

      <Section id="gagal" title="Materi gagal atau macet" desc="Gagal = galat saat diproses; macet = masih 'diproses' lebih dari 30 menit. Pesan galat membantu menemukan jenis file atau langkah AI yang bermasalah.">
        {failed.length === 0 ? (
          <Empty>Tidak ada materi yang gagal atau macet.</Empty>
        ) : (
          <ul className="space-y-2.5">
            {failed.map((m) => (
              <li key={String(m._id)} className="rounded-2xl bg-raised/60 p-3.5">
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Pill tone={m.status === "error" ? "danger" : "sun"}>{m.status === "error" ? "Gagal" : "Macet"}</Pill>
                  <span className="min-w-0 truncate font-semibold text-ink">{m.title}</span>
                  <Link href={`/admin/pengguna/${m.userId}`} className="hover:text-primary">{people.get(String(m.userId))?.name ?? "(akun dihapus)"}</Link>
                  <span className="ml-auto">{ago(dayWIB(m.updatedAt))}</span>
                </p>
                {m.error && <p className="mt-1.5 text-sm [overflow-wrap:anywhere]">{m.error}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="ai-harian" title="Permintaan AI per hari" desc="Perkiraan dari aktivitas yang memanggil AI. Garis abu = periode sebelumnya.">
          <TrendChart data={days.map((d) => ({ label: shortDate(d), value: aiDays.get(d) ?? 0 }))} compare={series(prevDays, aiDays)} unit="permintaan" />
        </Section>
        <Section id="ai" title="Pemakaian AI per fitur" desc={`${range} hari terakhir. Untuk memantau beban & biaya AI.`}>
          <HBars
            share
            rows={AI_EVENTS.map(([name, label]) => ({ label, value: aiByName.get(name)?.total ?? 0, key: name, note: `${formatNumber(aiByName.get(name)?.users ?? 0)} org` }))
              .filter((r) => r.value > 0)
              .sort((a, b) => b.value - a.value)}
            empty="Belum ada permintaan AI pada rentang ini."
          />
        </Section>
        <Section id="token" title="Token AI per fitur" desc={`${range} hari terakhir, dihitung dari respons penyedia (chat stream ditaksir dari panjang teks). Untuk memperkirakan biaya per fitur.`}>
          <HBars
            share
            rows={AI_FEATURES.map(([name, label]) => {
              const t = tokensBy.get(name);
              return { label, value: t ? t.tkIn + t.tkOut : 0, key: name, note: t ? `${formatNumber(t.calls)}x panggilan` : undefined };
            })
              .filter((r) => r.value > 0)
              .sort((a, b) => b.value - a.value)}
            empty="Belum ada pemakaian AI pada rentang ini."
          />
        </Section>
        <Section id="berat" title="Pemakai AI terberat" desc={`${range} hari terakhir. Angka jauh di atas yang lain bisa berarti spam atau skrip.`}>
          {heavy.length === 0 ? (
            <Empty>Belum ada permintaan AI.</Empty>
          ) : (
            <Table head={["Pengguna", "Permintaan", "Bagian"]} minWidth={380}>
              {heavy.map((h) => {
                const id = String(h._id);
                const u = people.get(id);
                return (
                  <tr key={id}>
                    <td>
                      <Link href={`/admin/pengguna/${id}`} className="flex items-center gap-2.5 font-semibold hover:text-primary">
                        <Avatar id={id} name={u?.name ?? "?"} v={u?.avatarAt} className={cn("size-8 text-xs", avatarTone(id))} />
                        <span className="truncate">{u?.name ?? "(akun dihapus)"}</span>
                      </Link>
                    </td>
                    <td className="tabular-nums">{formatNumber(h.n)}</td>
                    <td className="tabular-nums text-muted">{pct(h.n, aiTotal)}%</td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Section>
        <Section id="sumber" title="Sumber materi" desc={`Materi baru ${range} hari terakhir.`}>
          <HBars share rows={sources} empty="Belum ada materi baru." />
          <h3 className="mb-3 mt-6 text-sm font-semibold">Mode catatan</h3>
          <HBars share rows={modes} empty="Belum ada materi baru." />
        </Section>
        <Section id="matkul" title="Mata kuliah terbanyak" desc="Semua waktu." className="lg:col-span-2">
          <HBars rows={topSubjects} empty="Belum ada mata kuliah." />
        </Section>
      </div>
    </div>
  );
}
