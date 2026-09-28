import Link from "next/link";
import { isValidObjectId } from "mongoose";
import { ChevronRight, Equal, Percent, Swords, Trophy, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { campusDuelRanking, duelLists, duelStats, type DuelRow } from "@/lib/duel";
import { resolveCampus } from "@/lib/campuses";
import { splitChapters } from "@/lib/chapters";
import { fmtPoints } from "@/lib/duel-rules";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { CountUp, IconChip, PageHeader } from "@/components/ui";
import { CampusLogo } from "@/components/CampusLogo";
import { Material } from "@/models/Material";
import { User } from "@/models/User";
import { NewDuel, type DuelMaterial } from "./NewDuel";
import { CampusTag, PersonAvatar, ResultBadge } from "./parts";

export const metadata = { title: "Duel 1vs1" };
export const dynamic = "force-dynamic";

const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

function status(r: DuelRow, kind: "incoming" | "active" | "open" | "history") {
  if (kind === "history") return null;
  if (kind === "incoming") return "Menantangmu";
  if (kind === "open") return "Terbuka";
  if (r.myPos < r.count) return r.myPos ? `Giliranmu · soal ${r.myPos + 1}/${r.count}` : "Giliranmu";
  return r.other && r.otherPos > 0 ? `Lawan di soal ${Math.min(r.otherPos + 1, r.count)}/${r.count}` : "Menunggu lawan";
}

function Row({ r, kind }: { r: DuelRow; kind: "incoming" | "active" | "open" | "history" }) {
  const label = status(r, kind);
  const myTurn = kind === "active" && r.myPos < r.count;
  return (
    <li>
      <Link href={`/duel/${r.id}`} className="lift group flex items-center gap-3 rounded-3xl border-2 border-line bg-card p-3.5 sm:gap-4 sm:p-4">
        {r.other ? (
          <PersonAvatar p={r.other} className="size-11 text-base" />
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-dashed border-line font-bold text-muted">?</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[15px] font-semibold transition-colors group-hover:text-primary">{r.other?.name ?? "Siapa pun"}</span>
            {r.other && <CampusTag campus={r.other.campus} className="shrink-0 max-sm:hidden" />}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-muted">
            {r.title} · {r.count} soal
          </p>
        </div>
        <div className="shrink-0 text-right">
          {kind === "history" && r.result ? (
            <>
              <ResultBadge result={r.result} />
              <p className="mt-1 text-[13px] font-bold tabular-nums">
                {fmtPoints(r.myScore)} <span className="font-normal text-muted">–</span> {fmtPoints(r.otherScore)}
              </p>
            </>
          ) : kind === "incoming" || kind === "open" ? (
            <span className="btn-3d inline-flex h-9 items-center rounded-xl bg-primary px-3.5 text-[13px] font-bold text-on-primary pointer-coarse:h-11">Terima</span>
          ) : (
            <>
              <p className={cn("text-[13px] font-semibold", myTurn ? "text-primary" : "text-muted")}>{label}</p>
              <p className="mt-0.5 text-[11px] text-muted">{date(r.at)}</p>
            </>
          )}
        </div>
        {kind !== "incoming" && kind !== "open" && <ChevronRight className="size-4 shrink-0 text-muted max-sm:hidden" />}
      </Link>
    </li>
  );
}

function Section({ title, hint, rows, kind, empty }: { title: string; hint?: string; rows: DuelRow[]; kind: "incoming" | "active" | "open" | "history"; empty?: React.ReactNode }) {
  if (!rows.length && !empty) return null;
  return (
    <section className="fade-up">
      <h2 className="text-lg font-bold">{title}</h2>
      {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      {rows.length ? (
        <ul className="stagger mt-3 space-y-2.5">
          {rows.map((r) => (
            <Row key={r.id} r={r} kind={kind} />
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-3xl border-2 border-dashed border-line bg-card/60 px-5 py-6 text-center text-sm text-muted">{empty}</div>
      )}
    </section>
  );
}

export default async function DuelHome({ searchParams }: { searchParams: Promise<{ lawan?: string }> }) {
  const user = await requireUser();
  const meId = String(user._id);
  const { lawan } = await searchParams;
  const [lists, stats, ranking, materials, opponent] = await Promise.all([
    duelLists(meId),
    duelStats(meId),
    campusDuelRanking(),
    Material.find({ userId: user._id, status: "ready" }).sort({ createdAt: -1 }).limit(40).select("title summary").lean(),
    lawan && isValidObjectId(lawan) && lawan !== meId ? User.findById(lawan).select("name").lean() : null,
  ]);
  track(user._id, "buka:duel");

  const options: DuelMaterial[] = materials.map((m) => ({
    id: String(m._id),
    title: m.title,
    chapters: splitChapters(m.summary ?? "").chapters.map((c) => c.title),
  }));
  const ownCampus = resolveCampus(user.universityCode, user.university);
  const top = ranking.slice(0, 5);
  const own = ownCampus ? ranking.find((r) => r.code === ownCampus.code) : undefined;
  const fresh = !stats.total && !lists.active.length && !lists.incoming.length;

  const cards = [
    { label: "Menang", value: stats.menang, icon: Trophy, tone: "success" as const },
    { label: "Kalah", value: stats.kalah, icon: XCircle, tone: "danger" as const },
    { label: "Seri", value: stats.seri, icon: Equal, tone: "muted" as const },
    { label: "Tingkat menang", value: stats.rate, suffix: "%", icon: Percent, tone: "info" as const },
  ];

  return (
    <div className="mx-auto max-w-[1040px]">
      <PageHeader
        title="Duel 1vs1"
        description="Adu pemahaman dengan mahasiswa lain. Soal sama, waktu sama; yang paling tepat dan cepat menang."
        action={<NewDuel materials={options} opponent={opponent ? { id: String(opponent._id), name: opponent.name } : null} />}
      />

      <div className="stagger mb-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map((c, i) => (
          <div key={c.label} className="lift-quiet group flex flex-col gap-3 rounded-3xl border-2 border-line bg-card p-4 sm:flex-row sm:items-center sm:gap-3.5 sm:p-5">
            <IconChip tone={c.tone}>
              <c.icon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{c.label}</p>
              <p className="truncate text-2xl font-bold">
                <CountUp value={c.value} delay={i * 40 + 60} />
                {c.suffix}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-7">
          {fresh && (
            <section className="fade-up rounded-3xl border-2 border-line bg-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <IconChip>
                  <Swords className="size-5" />
                </IconChip>
                <p className="font-bold">Cara main</p>
              </div>
              <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                {[
                  ["Pilih materi", "AI membuat soal pilihan ganda dari catatan bab yang kamu pilih."],
                  ["Tantang lawan", "Kirim tautan ke teman, buka untuk siapa pun, atau tantang orang dari Leaderboard."],
                  ["Jawab cepat & tepat", "Tiap soal 20 detik. Benar = 500 poin + bonus cepat hingga 500."],
                ].map(([t, d], i) => (
                  <li key={t} className="rounded-2xl bg-paper p-3.5">
                    <p className="font-semibold">
                      <span className="text-primary">{i + 1}.</span> {t}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{d}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <Section title="Tantangan untukmu" rows={lists.incoming} kind="incoming" />
          <Section title="Sedang berlangsung" rows={lists.active} kind="active" />
          <Section
            title="Tantangan terbuka"
            hint="Dari mahasiswa lain, termasuk kampus lain. Siapa cepat, dia dapat."
            rows={lists.open}
            kind="open"
            empty="Belum ada tantangan terbuka. Buat duel terbuka agar mahasiswa kampus lain bisa menantangmu."
          />
          <Section title="Riwayat" rows={lists.history} kind="history" />
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <section className="fade-up rounded-3xl border-2 border-line bg-card p-4 sm:p-5">
            <h2 className="text-lg font-bold">Kampus Terkuat</h2>
            <p className="mt-0.5 text-[13px] text-muted">Kemenangan duel melawan kampus lain, 7 hari terakhir.</p>
            {top.length ? (
              <ol className="mt-4 space-y-2">
                {top.map((c) => (
                  <li key={c.code} className={cn("flex items-center gap-3 rounded-2xl px-2.5 py-2", c.code === ownCampus?.code && "bg-primary-soft")}>
                    <span className={cn("w-5 text-center text-sm font-bold tabular-nums", c.rank === 1 ? "text-sun" : "text-muted")}>{c.rank}</span>
                    <CampusLogo name={c.name} domain={c.domain} className="size-8 rounded-full" />
                    <span className={cn("min-w-0 flex-1 truncate text-sm font-semibold", c.code === ownCampus?.code && "text-primary")} title={c.name}>
                      {c.short}
                    </span>
                    <span className="shrink-0 text-sm font-bold tabular-nums">{c.wins}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 rounded-2xl border-2 border-dashed border-line px-4 py-5 text-center text-sm text-muted">Belum ada duel antarkampus minggu ini. Jadilah yang pertama membawa nama kampusmu!</p>
            )}
            {ownCampus && (
              <p className="mt-3 border-t-2 border-line pt-3 text-[13px] text-muted">
                {own ? (
                  <>
                    Kampusmu peringkat <b className="text-primary">#{own.rank}</b> dengan <b className="text-ink">{own.wins}</b> kemenangan.
                  </>
                ) : (
                  <>Menangkan duel melawan kampus lain untuk membawa kampusmu ke papan ini.</>
                )}
              </p>
            )}
            {!ownCampus && (
              <p className="mt-3 border-t-2 border-line pt-3 text-[13px] text-muted">
                <Link href="/profil" className="font-semibold text-primary hover:underline">Pilih kampus di profil</Link> agar kemenanganmu ikut dihitung.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
