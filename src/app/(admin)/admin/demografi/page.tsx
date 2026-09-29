import { internalIds, requireAdmin } from "@/lib/admin";
import { campusShortName, resolveCampus } from "@/lib/campuses";
import { DAILY, EXAM_TYPES, FIELDS, GOALS, INTERESTS, LEVELS, SEMESTERS, STRUGGLES, STUDY_TIMES, TONES } from "@/lib/onboarding";
import { pct } from "@/lib/admin-stats";
import { formatNumber } from "@/lib/utils";
import { User } from "@/models/User";
import { AdminHeader, HBars, Kpi, KpiRow, Section } from "../ui";

export const metadata = { title: "Admin · Demografi" };
export const dynamic = "force-dynamic";

type Group = { _id: unknown; n: number };
const label = (list: readonly { key: string; label: string }[], key: unknown) => list.find((x) => x.key === key)?.label ?? "Belum diisi";

/** Siapa pengguna kita (jawaban onboarding & kampus): dasar memilih contoh materi, bahasa promosi, dan prioritas fitur. */
export default async function DemographicsPage() {
  await requireAdmin();
  const [agg] = await User.aggregate<Record<"level" | "semester" | "field" | "goals" | "exams" | "struggles" | "interests" | "time" | "tone" | "daily" | "campus", Group[]>>([
    { $match: { onboarded: true, _id: { $nin: await internalIds() } } }, // tanpa akun admin & uji
    {
      $facet: {
        level: [{ $group: { _id: "$preferences.level", n: { $sum: 1 } } }],
        field: [{ $group: { _id: "$preferences.field", n: { $sum: 1 } } }],
        semester: [{ $match: { "preferences.semester": { $nin: ["", null] } } }, { $group: { _id: "$preferences.semester", n: { $sum: 1 } } }],
        goals: [{ $unwind: "$preferences.goals" }, { $group: { _id: "$preferences.goals", n: { $sum: 1 } } }],
        exams: [{ $unwind: "$preferences.examTypes" }, { $group: { _id: "$preferences.examTypes", n: { $sum: 1 } } }],
        struggles: [{ $unwind: "$preferences.struggles" }, { $group: { _id: "$preferences.struggles", n: { $sum: 1 } } }],
        interests: [{ $unwind: "$preferences.interests" }, { $group: { _id: "$preferences.interests", n: { $sum: 1 } } }],
        time: [{ $group: { _id: "$preferences.studyTime", n: { $sum: 1 } } }],
        tone: [{ $group: { _id: "$preferences.tone", n: { $sum: 1 } } }],
        daily: [{ $group: { _id: "$preferences.dailyMinutes", n: { $sum: 1 } } }],
        campus: [{ $match: { university: { $nin: ["", null] } } }, { $group: { _id: { code: "$universityCode", name: "$university" }, n: { $sum: 1 } } }],
      },
    },
  ]);

  const sorted = (groups: Group[], name: (key: unknown) => string) =>
    groups.map((g) => ({ label: name(g._id), value: g.n, key: String(g._id) })).sort((a, b) => b.value - a.value);
  // Kampus: gabungkan akun lama (nama saja) dengan kode resmi
  const campusTotals = new Map<string, number>();
  for (const g of agg.campus) {
    const id = g._id as { code?: string; name?: string };
    const c = resolveCampus(id.code, id.name);
    const name = c ? campusShortName(c) : (id.name ?? "").trim();
    campusTotals.set(name, (campusTotals.get(name) ?? 0) + g.n);
  }
  const campuses = [...campusTotals].map(([name, n]) => ({ label: name, value: n })).sort((a, b) => b.value - a.value);
  const total = agg.level.reduce((sum, g) => sum + g.n, 0);
  const top = (rows: { label: string; value: number }[]) => (rows[0] && rows[0].label !== "Belum diisi" ? `${rows[0].label} (${pct(rows[0].value, total)}%)` : "–");
  const fields = sorted(agg.field, (k) => label(FIELDS, k));
  const levels = sorted(agg.level, (k) => label(LEVELS, k));
  const goals = sorted(agg.goals, (k) => label(GOALS, k));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <AdminHeader title="Demografi" desc={`Dari jawaban onboarding ${formatNumber(total)} pengguna. Berguna untuk memilih contoh materi, bahasa promosi, dan fitur yang diprioritaskan.`} />

      <KpiRow>
        <Kpi label="Pengguna onboarding" value={total} />
        <Kpi label="Kampus berbeda" value={campusTotals.size} sub={campuses[0] ? `terbanyak ${campuses[0].label}` : undefined} />
        <Kpi label="Bidang terbanyak" value={<span className="text-lg">{fields[0]?.label ?? "–"}</span>} sub={top(fields)} />
        <Kpi label="Tujuan terbanyak" value={<span className="text-lg">{goals[0]?.label ?? "–"}</span>} sub={goals[0] ? `${pct(goals[0].value, total)}% memilih` : undefined} />
      </KpiRow>

      <div className="grid gap-5 md:grid-cols-2">
        <Section id="kampus" title="Kampus terbanyak" desc="10 teratas.">
          <HBars share of={total} rows={campuses.slice(0, 10)} empty="Belum ada yang mengisi kampus." />
        </Section>
        <Section id="bidang" title="Bidang studi">
          <HBars share rows={fields} />
        </Section>
        <Section id="jenjang" title="Jenjang">
          <HBars share rows={levels} />
        </Section>
        <Section id="tujuan" title="Tujuan belajar" desc="Satu orang bisa memilih beberapa.">
          <HBars rows={goals.map((r) => ({ ...r, note: `${pct(r.value, total)}%` }))} />
        </Section>
        <Section id="hambatan" title="Yang menghambat belajar" desc="Satu orang bisa memilih beberapa. Dasar fitur bantuan berikutnya.">
          <HBars rows={sorted(agg.struggles, (k) => label(STRUGGLES, k)).map((r) => ({ ...r, note: `${pct(r.value, total)}%` }))} empty="Belum ada yang mengisi." />
        </Section>
        <Section id="ujian" title="Bentuk soal ujian di kampus" desc="Satu orang bisa memilih beberapa.">
          <HBars rows={sorted(agg.exams, (k) => label(EXAM_TYPES, k)).map((r) => ({ ...r, note: `${pct(r.value, total)}%` }))} empty="Belum ada yang mengisi." />
        </Section>
        <Section id="semester" title="Semester" desc="Hanya jenjang D3/S1/S2.">
          <HBars share rows={sorted(agg.semester, (k) => label(SEMESTERS, k))} empty="Belum ada yang mengisi." />
        </Section>
        <Section id="minat" title="Minat di luar kuliah" desc="Dipakai AI untuk contoh sesekali.">
          <HBars rows={sorted(agg.interests, (k) => label(INTERESTS, k)).map((r) => ({ ...r, note: `${pct(r.value, total)}%` }))} empty="Belum ada yang mengisi." />
        </Section>
        <Section id="waktu" title="Waktu belajar favorit">
          <HBars share rows={sorted(agg.time, (k) => label(STUDY_TIMES, k))} />
        </Section>
        <Section id="target" title="Target belajar harian">
          <HBars share rows={sorted(agg.daily, (k) => DAILY.find((d) => d.minutes === k)?.desc ?? (k ? `${k} menit` : "Belum diisi"))} />
        </Section>
        <Section id="gaya" title="Gaya bahasa AI">
          <HBars share rows={sorted(agg.tone, (k) => label(TONES, k))} />
        </Section>
      </div>
    </div>
  );
}
