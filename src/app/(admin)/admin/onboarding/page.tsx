import Link from "next/link";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { change, countByDay, lastDays, parseRange, pct, series, shortDate } from "@/lib/admin-stats";
import { GUEST_STATUS, clock, guestCampus, guestFilter, guestName, guestStatusOf, idleCutoff, median, parseGuestStatus, stepTimeline, type GuestStatus } from "@/lib/admin-guests";
import { DEVICE_LABELS, sourceLabel } from "@/lib/guest-onboarding";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, STYLES, TONES } from "@/lib/onboarding";
import { STEP_LABELS, STEP_ORDER, type Answers } from "@/lib/onboarding-draft";
import { dayWIB, startOfDayWIB } from "@/lib/date";
import { duration } from "@/lib/usage";
import { formatNumber } from "@/lib/utils";
import { GuestOnboarding } from "@/models/GuestOnboarding";
import { TrendChart } from "../charts";
import { AdminHeader, Empty, HBars, Kpi, KpiRow, Pager, Pill, RangePicker, Section, Segmented, Table } from "../ui";

export const metadata = { title: "Admin · Kenalan Tamu" };
export const dynamic = "force-dynamic";

const PER_PAGE = 25;

type Params = { rentang?: string; status?: string; hal?: string };
type Doc = {
  startedAt: Date; lastAt: Date; step?: string | null; stepAt?: unknown; answers?: unknown; source?: string | null; inApp?: string | null;
  device?: string | null; visits?: number | null; linked?: boolean | null; outcome?: string | null;
};

const stepMap = (d: Doc) => (d.stepAt ?? {}) as Record<string, unknown>;
const answersOf = (d: Doc) => (d.answers ?? {}) as Partial<Answers>;
const label = (list: readonly { key: string; label: string }[], key: string) => list.find((x) => x.key === key)?.label ?? key;
const TONE = { daftar: "success", masuk: "info", mengisi: "sun", akun: "danger", berhenti: "muted" } as const;

/**
 * Kenalan Tamu: pengunjung yang membuka /onboarding SEBELUM punya akun (mis. dari tautan Instagram). Corong per layar,
 * asal kunjungan, jawaban yang mereka isi (juga yang tidak jadi daftar), dan daftar tamu dengan detail lengkap.
 */
export default async function GuestOnboardingPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const params = await searchParams;
  const range = parseRange(params.rentang);
  const status = parseGuestStatus(params.status);
  const days = lastDays(range);
  const prevDays = lastDays(range * 2).slice(0, range);
  const since = startOfDayWIB(days[0]);
  const prevSince = startOfDayWIB(prevDays[0]);

  const href = (p: { rentang?: number; status?: GuestStatus; hal?: number }) => {
    const s = new URLSearchParams();
    const r = p.rentang ?? range;
    const st = p.status ?? status;
    if (r !== 30) s.set("rentang", String(r));
    if (st !== "semua") s.set("status", st);
    if (p.hal && p.hal > 1) s.set("hal", String(p.hal));
    return "/admin/onboarding" + (s.size ? `?${s.toString()}` : "");
  };

  const statuses = Object.keys(GUEST_STATUS) as GuestStatus[];
  const [docs, counts] = await Promise.all([
    GuestOnboarding.find({ startedAt: { $gte: prevSince } }).select("startedAt lastAt step stepAt answers source inApp device visits linked outcome").limit(30000).lean<Doc[]>(),
    Promise.all(statuses.map((s) => GuestOnboarding.countDocuments(guestFilter(s, since)))),
  ]);
  const cur = docs.filter((d) => d.startedAt >= since);
  const prev = docs.filter((d) => d.startedAt < since);

  // --- Ringkasan
  const opened = cur.length;
  const hasAccount = (list: Doc[]) => list.filter((d) => stepMap(d).account).length;
  const signed = (list: Doc[]) => list.filter((d) => d.outcome === "daftar").length;
  const toAccount = cur.filter((d) => stepMap(d).account && (d.visits ?? 1) <= 1).map((d) => (new Date(stepMap(d).account as string).getTime() - d.startedAt.getTime()) / 1000);
  const medianToAccount = median(toAccount.filter((s) => s >= 0));
  const openDays = countByDay(docs.map((d) => dayWIB(d.startedAt)));
  const signDays = countByDay(docs.filter((d) => d.outcome === "daftar").map((d) => dayWIB(d.startedAt)));
  const trend = (map: Map<string, number>) => ({ data: days.map((d) => ({ label: shortDate(d), value: map.get(d) ?? 0 })), compare: series(prevDays, map) });

  // --- Corong per layar. "Sampai" = layar itu (atau layar setelahnya) pernah dibuka; semester hanya untuk D3/S1/S2.
  const order = STEP_ORDER as readonly string[];
  const furthest = (d: Doc) => Math.max(0, ...Object.keys(stepMap(d)).map((k) => order.indexOf(k)));
  const idleBefore = idleCutoff();
  const funnel = STEP_ORDER.map((key, index) => {
    const reached = cur.filter((d) => (key === "welcome" ? true : key === "semester" ? !!stepMap(d).semester : furthest(d) >= index));
    const stuck = cur.filter((d) => d.step === key && !d.linked && d.lastAt.getTime() < idleBefore).length;
    // Lama di layar = selisih ke layar berikutnya yang dibuka; jeda > 30 menit (pergi lalu kembali) tidak dihitung
    const gaps = reached.flatMap((d) => {
      const line = stepTimeline(d.stepAt);
      const at = line.findIndex((s) => s.key === key);
      if (at < 0 || !line[at + 1]) return [];
      const gap = (line[at + 1].at.getTime() - line[at].at.getTime()) / 1000;
      return gap >= 0 && gap <= 1800 ? [gap] : [];
    });
    return { key, label: STEP_LABELS[key], reached: reached.length, stuck, dwell: median(gaps) };
  });
  const worst = funnel.reduce<(typeof funnel)[number] | null>((w, f) => (f.stuck > (w?.stuck ?? 0) ? f : w), null);
  const accountRow = funnel.find((f) => f.key === "account");

  // --- Asal kunjungan
  const group = (pick: (d: Doc) => string) => {
    const map = new Map<string, { n: number; signed: number }>();
    for (const d of cur) {
      const k = pick(d);
      if (!k) continue;
      const g = map.get(k) ?? { n: 0, signed: 0 };
      g.n++;
      if (d.outcome === "daftar") g.signed++;
      map.set(k, g);
    }
    return [...map].sort((a, b) => b[1].n - a[1].n);
  };
  const withConversion = (rows: [string, { n: number; signed: number }][], name: (k: string) => string) =>
    rows.map(([k, g]) => ({ label: name(k), value: g.n, key: k, note: `${g.signed} daftar · ${pct(g.signed, g.n)}%` }));
  const sources = withConversion(group((d) => d.source || "langsung"), sourceLabel);
  const devices = withConversion(group((d) => d.device || "hp"), (k) => DEVICE_LABELS[k] ?? k);
  const inApps = withConversion(group((d) => d.inApp ?? ""), sourceLabel);

  // --- Jawaban tamu (termasuk yang tidak jadi daftar)
  function tally(pick: (a: Partial<Answers>) => string[], name: (key: string) => string, top = 12) {
    const map = new Map<string, number>();
    let base = 0;
    for (const d of cur) {
      const values = pick(answersOf(d)).filter(Boolean);
      if (!values.length) continue;
      base++;
      for (const v of new Set(values)) map.set(v, (map.get(v) ?? 0) + 1);
    }
    return { base, rows: [...map].map(([key, value]) => ({ key, label: name(key), value })).sort((a, b) => b.value - a.value).slice(0, top) };
  }
  const answerSections = [
    { id: "kampus", title: "Kampus", ...tally((a) => [guestCampus(a)], (k) => k, 10) },
    { id: "prodi", title: "Program studi yang diketik", ...tally((a) => [a.program?.trim().toLowerCase() ?? ""], (k) => k, 10) },
    { id: "jenjang", title: "Jenjang", ...tally((a) => [a.level ?? ""], (k) => label(LEVELS, k)) },
    { id: "semester", title: "Semester", ...tally((a) => [a.semester ?? ""], (k) => label(SEMESTERS, k)) },
    { id: "bidang", title: "Bidang studi", ...tally((a) => [a.field ?? ""], (k) => label(FIELDS, k)) },
    { id: "tujuan", title: "Tujuan belajar", ...tally((a) => a.goals ?? [], (k) => label(GOALS, k)) },
    { id: "ujian", title: "Bentuk soal ujian", ...tally((a) => a.examTypes ?? [], (k) => label(EXAM_TYPES, k)) },
    { id: "hambatan", title: "Yang menghambat belajar", ...tally((a) => a.struggles ?? [], (k) => label(STRUGGLES, k)) },
    { id: "minat", title: "Minat di luar kuliah", ...tally((a) => a.interests ?? [], (k) => label(INTERESTS, k)) },
    { id: "target", title: "Target belajar harian", ...tally((a) => (a.dailyMinutes ? [String(a.dailyMinutes)] : []), (k) => DAILY.find((d) => String(d.minutes) === k)?.desc ?? `${k} menit`) },
    { id: "waktu", title: "Waktu belajar favorit", ...tally((a) => [a.studyTime ?? ""], (k) => label(STUDY_TIMES, k)) },
    { id: "gaya", title: "Gaya penjelasan", ...tally((a) => a.styles ?? [], (k) => label(STYLES, k)) },
    { id: "bahasa", title: "Gaya bahasa AI", ...tally((a) => [a.tone ?? ""], (k) => label(TONES, k)) },
  ];

  // --- Daftar tamu (dengan status yang dipilih)
  const total = counts[statuses.indexOf(status)];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.hal)) || 1));
  const list = await GuestOnboarding.find(guestFilter(status, since))
    .sort({ startedAt: -1 })
    .skip((page - 1) * PER_PAGE)
    .limit(PER_PAGE)
    .select("startedAt lastAt step stepAt answers source inApp device visits linked outcome")
    .lean<(Doc & { _id: unknown })[]>();

  const exportHref = `/api/admin/onboarding/ekspor?${new URLSearchParams({ rentang: String(range), status }).toString()}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader
        title="Kenalan Tamu"
        desc="Pengunjung yang mengisi kenalan (/onboarding) sebelum punya akun, mis. dari link Instagram: sampai layar mana, dari mana asalnya, apa jawabannya, dan berapa yang jadi akun."
      >
        <RangePicker range={range} href={(r) => href({ rentang: r, hal: 1 })} />
        <a href={exportHref} download className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-[13px] font-semibold transition-colors hover:border-primary/50 pointer-coarse:h-11">
          <Download className="size-4" strokeWidth={1.8} /> Ekspor CSV
        </a>
      </AdminHeader>

      <KpiRow>
        <Kpi label="Membuka kenalan" value={opened} delta={change(opened, prev.length)} sub={`${range} hari`} />
        <Kpi label="Sampai layar akun" value={hasAccount(cur)} delta={change(hasAccount(cur), hasAccount(prev))} sub={`${pct(hasAccount(cur), opened)}% dari yang membuka`} />
        <Kpi label="Jadi akun baru" value={signed(cur)} delta={change(signed(cur), signed(prev))} sub={`${pct(signed(cur), opened)}% dari yang membuka`} />
        <Kpi label="Median waktu mengisi" value={medianToAccount === null ? "–" : duration(medianToAccount)} sub="dari membuka sampai layar akun (sekali duduk)" />
      </KpiRow>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section id="tren" title="Tamu per hari" desc="Garis abu = periode sebelumnya.">
          <TrendChart {...trend(openDays)} unit="tamu" />
        </Section>
        <Section id="tren-daftar" title="Jadi akun per hari" desc="Menurut hari tamu pertama kali membuka.">
          <TrendChart {...trend(signDays)} unit="akun" />
        </Section>
      </div>

      <Section id="corong" title="Corong per layar" desc={`${range} hari terakhir. "Berhenti di sini" = layar terakhir tamu yang tidak aktif > 30 menit dan tidak jadi akun. Semester hanya muncul untuk D3/S1/S2.`}>
        {opened === 0 ? (
          <Empty>Belum ada tamu yang membuka kenalan pada rentang ini.</Empty>
        ) : (
          <>
            <Table head={["Layar", "Sampai", "Berhenti di sini", "Median di layar"]} minWidth={560}>
              {funnel.map((f) => (
                <tr key={f.key}>
                  <td className="whitespace-nowrap font-medium">{f.label}</td>
                  <td className="min-w-[220px]">
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 rounded-[4px] bg-raised">
                        <div className="h-full rounded-[4px] bg-primary" style={{ width: `${pct(f.reached, opened)}%`, minWidth: f.reached ? 3 : 0 }} />
                      </div>
                      <span className="w-24 shrink-0 text-right tabular-nums">
                        <b>{formatNumber(f.reached)}</b> <span className="text-xs text-muted">{pct(f.reached, opened)}%</span>
                      </span>
                    </div>
                  </td>
                  <td className="tabular-nums">{f.stuck ? <span className="font-semibold text-danger">{formatNumber(f.stuck)}</span> : <span className="text-muted">0</span>}</td>
                  <td className="whitespace-nowrap tabular-nums text-muted">{f.dwell === null ? "–" : duration(f.dwell)}</td>
                </tr>
              ))}
              <tr>
                <td className="whitespace-nowrap font-medium">Jadi akun baru</td>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 rounded-[4px] bg-raised">
                      <div className="h-full rounded-[4px] bg-success" style={{ width: `${pct(signed(cur), opened)}%`, minWidth: signed(cur) ? 3 : 0 }} />
                    </div>
                    <span className="w-24 shrink-0 text-right tabular-nums">
                      <b>{formatNumber(signed(cur))}</b> <span className="text-xs text-muted">{pct(signed(cur), opened)}%</span>
                    </span>
                  </div>
                </td>
                <td className="text-muted">–</td>
                <td className="text-muted">–</td>
              </tr>
            </Table>
            {worst && worst.stuck > 0 && (
              <p className="mt-4 rounded-2xl bg-sun-soft px-3.5 py-2.5 text-sm text-ink">
                Paling banyak berhenti di layar <b>{worst.label}</b> ({formatNumber(worst.stuck)} tamu).
                {accountRow && accountRow.stuck > 0 && worst.key !== "account" && <> {formatNumber(accountRow.stuck)} tamu sudah menjawab semua tapi berhenti di layar akun.</>}
              </p>
            )}
          </>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Section id="sumber" title="Asal kunjungan" desc="Dari mana mereka datang (utm_source, perujuk, atau browser aplikasi).">
          <HBars rows={sources} empty="Belum ada data." />
        </Section>
        <Section id="perangkat" title="Perangkat">
          <HBars rows={devices} empty="Belum ada data." />
        </Section>
        <Section id="browser" title="Browser di dalam aplikasi" desc="Tautan dibuka di Instagram/TikTok, bukan Chrome/Safari.">
          <HBars rows={inApps} empty="Semua dibuka di browser biasa." />
        </Section>
      </div>

      <Section id="jawaban" title="Jawaban tamu" desc={`Dari ${formatNumber(opened)} tamu ${range} hari terakhir, termasuk yang tidak jadi daftar. Persen dihitung dari yang menjawab pertanyaan itu.`}>
        <div className="grid gap-x-8 gap-y-7 md:grid-cols-2">
          {answerSections.map((s) => (
            <div key={s.id}>
              <h3 className="mb-3 flex items-baseline justify-between gap-3 text-sm font-semibold">
                {s.title}
                <span className="text-xs font-normal text-muted">{formatNumber(s.base)} menjawab</span>
              </h3>
              <HBars share of={s.base} rows={s.rows} empty="Belum ada yang mengisi." />
            </div>
          ))}
        </div>
      </Section>

      <Section id="daftar" title="Daftar tamu" desc={`${formatNumber(total)} tamu · ${GUEST_STATUS[status]}. Buka satu tamu untuk melihat jawaban lengkap dan jejak layarnya.`}>
        <div className="mb-4">
          <Segmented
            label="Status tamu"
            current={status}
            items={statuses.map((s, i) => ({ key: s, label: `${GUEST_STATUS[s]} (${formatNumber(counts[i])})`, href: href({ status: s, hal: 1 }) }))}
          />
        </div>
        {list.length === 0 ? (
          <Empty>Tidak ada tamu dengan status ini.</Empty>
        ) : (
          <Table head={["Mulai", "Tamu", "Kampus", "Jenjang · bidang", "Layar terakhir", "Sumber", "Perangkat", "Lama", "Status"]} minWidth={1040}>
            {list.map((d) => {
              const a = answersOf(d);
              const st = guestStatusOf(d);
              return (
                <tr key={String(d._id)} className="transition-colors hover:bg-raised/50">
                  <td className="whitespace-nowrap text-muted">{clock(d.startedAt)}</td>
                  <td>
                    <Link href={`/admin/onboarding/${String(d._id)}`} className="block max-w-[210px]">
                      <span className="block truncate font-semibold hover:text-primary">{guestName(a)}</span>
                      {a.program?.trim() && <span className="block truncate text-xs text-muted">{a.program.trim()}</span>}
                    </Link>
                  </td>
                  <td className="max-w-[150px] truncate text-muted" title={a.university ?? ""}>{guestCampus(a) || "–"}</td>
                  <td className="max-w-[170px] truncate text-muted">{[a.level && label(LEVELS, a.level), a.field && label(FIELDS, a.field)].filter(Boolean).join(" · ") || "–"}</td>
                  <td className="whitespace-nowrap">{STEP_LABELS[(d.step ?? "welcome") as keyof typeof STEP_LABELS] ?? d.step}</td>
                  <td className="whitespace-nowrap text-muted">{sourceLabel(d.source || "langsung")}{d.inApp && d.inApp !== d.source ? ` (${sourceLabel(d.inApp)})` : ""}</td>
                  <td className="whitespace-nowrap text-muted">{DEVICE_LABELS[d.device ?? "hp"] ?? d.device}</td>
                  <td className="whitespace-nowrap tabular-nums text-muted">{duration(Math.max(0, (d.lastAt.getTime() - d.startedAt.getTime()) / 1000))}</td>
                  <td>
                    <Pill tone={TONE[st]}>{GUEST_STATUS[st]}</Pill>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
        <Pager page={page} pages={pages} href={(p) => href({ hal: p })} label="Halaman tamu" />
      </Section>

      <p className="text-xs leading-relaxed text-muted">
        Kunjunganmu sendiri bisa dikecualikan: buka <b>/onboarding?tes=1</b> sekali di perangkat yang kamu pakai untuk mencoba (kembali dicatat dengan <b>?tes=0</b>).
        Tamu yang tidak pernah punya akun dihapus otomatis setelah 1 tahun; catatan tamu ikut terhapus saat akunnya dihapus.
      </p>
    </div>
  );
}
