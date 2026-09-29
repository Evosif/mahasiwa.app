import Link from "next/link";
import { ADMIN_EMAILS, internalIds, requireAdmin } from "@/lib/admin";
import { AI_EVENTS, shortDate } from "@/lib/admin-stats";
import { duration } from "@/lib/usage";
import { cn, formatNumber } from "@/lib/utils";
import { dayWIB, todayWIB } from "@/lib/date";
import { Avatar, avatarTone } from "@/components/Avatar";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Activity } from "@/models/Activity";
import { Visit } from "@/models/Visit";
import { InternalToggle } from "../InternalToggle";
import { AdminHeader, Empty, Kpi, KpiRow, Pill, Section, Table } from "../ui";

export const metadata = { title: "Admin · Kualitas Data" };
export const dynamic = "force-dynamic";

// Kemungkinan akun uji: domain/email/nama yang biasa dipakai untuk mencoba
const TEST_EMAIL = /(@(t\.id|test\.|example\.|mailinator\.|yopmail\.|tempmail|10minutemail))|^(test|tes|coba|dummy|desain)[._+\d-]*@/i;
const TEST_NAME = /\b(test|tes|testing|coba|dummy|asdf|qwerty)\b/i;

const XP_LIMIT = 500; // XP sehari di atas ini hampir mustahil dari belajar biasa
const SESSION_LIMIT = 4 * 3600; // sesi aktif > 4 jam
const AI_LIMIT = 150; // permintaan AI sehari

type Person = { _id: unknown; name: string; email?: string; avatarAt?: number | null };

function PersonCell({ id, people }: { id: string; people: Map<string, Person> }) {
  const u = people.get(id);
  return (
    <Link href={`/admin/pengguna/${id}`} className="flex items-center gap-2.5 hover:text-primary">
      <Avatar id={id} name={u?.name ?? "?"} v={u?.avatarAt} className={cn("size-8 text-xs", avatarTone(id))} />
      <span className="min-w-0">
        <span className="block max-w-[220px] truncate font-semibold">{u?.name ?? "(akun dihapus)"}</span>
        {u?.email && <span className="block max-w-[220px] truncate text-xs text-muted">{u.email}</span>}
      </span>
    </Link>
  );
}

/**
 * Kualitas data analisa: akun yang dikecualikan (admin & akun uji), kandidat akun uji, anomali yang bisa merusak
 * angka (XP tidak wajar, sesi terlalu panjang, spam AI), dan sejak kapan tiap data dicatat.
 */
export default async function DataQualityPage() {
  await requireAdmin();
  const exclude = await internalIds();
  const [excluded, candidates, firstEvent, firstVisit, firstXp, eventsToday, visitsTotal, xpSpikes, longSessions, aiSpikes] = await Promise.all([
    User.find({ _id: { $in: exclude } }).select("name email avatarAt internal").lean(),
    User.find({ _id: { $nin: exclude }, $or: [{ email: TEST_EMAIL }, { name: TEST_NAME }] }).limit(20).select("name email avatarAt createdAt").lean(),
    Event.findOne().sort({ day: 1 }).select("day").lean(),
    Visit.findOne().sort({ startAt: 1 }).select("day").lean(),
    Activity.findOne().sort({ date: 1 }).select("date").lean(),
    Event.aggregate<{ n: number }>([{ $match: { day: todayWIB() } }, { $group: { _id: null, n: { $sum: "$count" } } }]),
    Visit.countDocuments(),
    Activity.find({ xp: { $gt: XP_LIMIT }, userId: { $nin: exclude } }).sort({ xp: -1 }).limit(10).lean(),
    Visit.find({ activeSec: { $gt: SESSION_LIMIT }, userId: { $nin: exclude } }).sort({ activeSec: -1 }).limit(10).select("userId day activeSec").lean(),
    Event.aggregate<{ _id: { u: unknown; d: string }; n: number }>([
      { $match: { day: { $gte: todayWIB(29) }, name: { $in: AI_EVENTS.map(([n]) => n) }, userId: { $nin: exclude } } },
      { $group: { _id: { u: "$userId", d: "$day" }, n: { $sum: "$count" } } },
      { $match: { n: { $gt: AI_LIMIT } } },
      { $sort: { n: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const people = new Map<string, Person>(
    (await User.find({ _id: { $in: [...xpSpikes.map((x) => x.userId), ...longSessions.map((v) => v.userId), ...aiSpikes.map((a) => a._id.u)] } }).select("name email avatarAt").lean()).map((u) => [String(u._id), u]),
  );
  for (const u of [...excluded, ...candidates]) people.set(String(u._id), u);
  const anomalies = xpSpikes.length + longSessions.length + aiSpikes.length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <AdminHeader title="Kualitas Data" desc="Supaya angka di dasbor mencerminkan mahasiswa sungguhan: akun admin & uji dikecualikan, anomali ditandai." />

      <KpiRow>
        <Kpi label="Akun dikecualikan" value={excluded.length} sub="admin + akun uji" />
        <Kpi label="Kemungkinan akun uji" value={candidates.length} sub="belum ditandai" />
        <Kpi label="Anomali" value={anomalies} sub="XP, sesi, atau AI tidak wajar" />
        <Kpi label="Aktivitas hari ini" value={eventsToday[0]?.n ?? 0} sub={`${formatNumber(visitsTotal)} sesi tercatat`} />
      </KpiRow>

      <Section id="sumber" title="Sejak kapan data dicatat" desc="Angka sebelum tanggal ini tidak ada, jadi perbandingan periode lama bisa terlihat naik tajam.">
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            ["XP harian", firstXp?.date, "streak, leaderboard, hari aktif lama"],
            ["Aktivitas & fitur", firstEvent?.day, "kunjungan, fitur dibuka/dipakai"],
            ["Waktu aktif & sesi", firstVisit?.day, "durasi, langsung keluar, tempat keluar"],
          ].map(([k, v, d]) => (
            <div key={k} className="rounded-2xl bg-raised/60 p-3.5">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-0.5 text-lg font-semibold">{v ? shortDate(v) : "Belum ada"}</dd>
              <dd className="text-xs text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="dikecualikan" title="Akun yang tidak dihitung" desc="Semua halaman analisa mengabaikan akun ini. Akun admin selalu dikecualikan.">
        <Table head={["Akun", "Jenis", ""]} minWidth={480}>
          {excluded.map((u) => {
            const id = String(u._id);
            const admin = ADMIN_EMAILS.includes(u.email);
            return (
              <tr key={id}>
                <td><PersonCell id={id} people={people} /></td>
                <td>{admin ? <Pill tone="info">Admin</Pill> : <Pill tone="muted">Akun uji</Pill>}</td>
                <td className="text-right">{!admin && <InternalToggle id={id} internal compact />}</td>
              </tr>
            );
          })}
        </Table>
      </Section>

      <Section id="kandidat" title="Kemungkinan akun uji" desc="Email atau nama yang mirip akun percobaan (mis. @t.id, test, coba). Periksa dulu, lalu tandai bila benar.">
        {candidates.length === 0 ? (
          <Empty>Tidak ada akun yang mencurigakan.</Empty>
        ) : (
          <Table head={["Akun", "Daftar", ""]} minWidth={480}>
            {candidates.map((u) => {
              const id = String(u._id);
              return (
                <tr key={id}>
                  <td><PersonCell id={id} people={people} /></td>
                  <td className="whitespace-nowrap text-muted">{shortDate(dayWIB(u.createdAt))}</td>
                  <td className="text-right"><InternalToggle id={id} internal={false} compact /></td>
                </tr>
              );
            })}
          </Table>
        )}
      </Section>

      <Section id="anomali" title="Anomali" desc="Bisa berarti kecurangan, skrip, atau bug pencatatan. Buka akunnya untuk memeriksa; blokir atau sembunyikan dari peringkat bila perlu.">
        {anomalies === 0 ? (
          <Empty>Tidak ada anomali.</Empty>
        ) : (
          <Table head={["Akun", "Masalah", "Tanggal"]} minWidth={520}>
            {xpSpikes.map((x) => (
              <tr key={String(x._id)}>
                <td><PersonCell id={String(x.userId)} people={people} /></td>
                <td><Pill tone="sun">XP {formatNumber(x.xp)} sehari</Pill></td>
                <td className="whitespace-nowrap text-muted">{shortDate(x.date)}</td>
              </tr>
            ))}
            {longSessions.map((v) => (
              <tr key={String(v._id)}>
                <td><PersonCell id={String(v.userId)} people={people} /></td>
                <td><Pill tone="sun">Sesi aktif {duration(v.activeSec)}</Pill></td>
                <td className="whitespace-nowrap text-muted">{shortDate(v.day)}</td>
              </tr>
            ))}
            {aiSpikes.map((a) => (
              <tr key={`${a._id.u}-${a._id.d}`}>
                <td><PersonCell id={String(a._id.u)} people={people} /></td>
                <td><Pill tone="danger">{formatNumber(a.n)} permintaan AI sehari</Pill></td>
                <td className="whitespace-nowrap text-muted">{shortDate(a._id.d)}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section id="cara" title="Cara data dibersihkan">
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          <li>Akun admin & akun uji tidak dihitung di semua halaman analisa, dan waktu aktifnya tidak dicatat.</li>
          <li>Waktu aktif hanya dihitung saat tab terlihat dan ada gerakan dalam 2 menit terakhir; tab yang ditinggal tidak menambah menit.</li>
          <li>Satu detak paling banyak 60 detik, dan jeda lebih dari 30 menit dihitung sebagai sesi baru.</li>
          <li>Alamat halaman disimpan sebagai nama bagian (Bab, Kuis, …) tanpa ID materi, tanpa isi catatan.</li>
          <li>&quot;Aktif&quot; = membuka aplikasi atau mendapat XP pada hari itu. Semua tanggal memakai WIB.</li>
        </ul>
      </Section>
    </div>
  );
}
