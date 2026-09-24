import Link from "next/link";
import { ArrowRight, BookA, Mic, NotebookPen, PenLine, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { cn, timeAgo } from "@/lib/utils";
import { IconChip, PageHeader } from "@/components/ui";
import { Flashcard } from "@/models/Flashcard";
import { Essay, Speaking } from "@/models/EnglishLab";

export const metadata = { title: "English Lab" };

const panel = "rounded-3xl border-2 border-line bg-card";

export default async function EnglishPage() {
  const user = await requireUser();
  const [vocab, dueVocab, essays, speakings, lastSpeak, lastEssay] = await Promise.all([
    Flashcard.countDocuments({ userId: user._id, kind: "vocab" }),
    Flashcard.countDocuments({ userId: user._id, kind: "vocab", dueAt: { $lte: new Date() } }),
    Essay.countDocuments({ userId: user._id }),
    Speaking.countDocuments({ userId: user._id }),
    Speaking.find({ userId: user._id }).sort({ createdAt: -1 }).limit(4).select("question mode feedback.band createdAt").lean(),
    Essay.find({ userId: user._id }).sort({ createdAt: -1 }).limit(4).select("prompt taskType feedback.band feedback.score createdAt").lean(),
  ]);

  const recent = [
    ...lastSpeak.map((s) => ({
      id: String(s._id),
      href: `/speaking/${s._id}`,
      kind: "Speaking" as const,
      title: s.question || "Latihan speaking",
      score: s.feedback?.band ? `Band ${s.feedback.band}` : "",
      at: s.createdAt,
    })),
    ...lastEssay.map((e) => ({
      id: String(e._id),
      href: `/writing/${e._id}`,
      kind: "Writing" as const,
      title: e.prompt || e.taskType || "Tulisan",
      score: e.feedback?.band ? `Band ${e.feedback.band}` : e.feedback?.score != null ? `Skor ${e.feedback.score}` : "",
      at: e.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 4);
  const lastBand = recent.find((r) => r.score.startsWith("Band"))?.score.replace("Band ", "");

  const stats = [
    { label: "Latihan Speaking", value: speakings, icon: Mic, tone: "primary" as const },
    { label: "Tulisan Dinilai", value: essays, icon: PenLine, tone: "info" as const },
    { label: "Kosakata", value: vocab, icon: BookA, tone: "success" as const },
    { label: "Band Terakhir", value: lastBand ?? "–", icon: Sparkles, tone: "sun" as const },
  ];

  const tools = [
    {
      href: "/speaking",
      icon: Mic,
      tone: "primary" as const,
      title: "Speaking",
      desc: "Rekam jawabanmu dan dapat penilaian beserta contoh jawaban yang lebih baik.",
      tags: ["Fluency", "Grammar", "Vocabulary"],
      cta: "Mulai bicara",
    },
    {
      href: "/writing",
      icon: PenLine,
      tone: "info" as const,
      title: "Cek Tulisan",
      desc: "Esai, paragraf, atau email dinilai per aspek, lengkap dengan koreksi kalimat.",
      tags: ["Koreksi", "Revisi", "Band IELTS"],
      cta: "Cek tulisan",
    },
    {
      href: "/vocab",
      icon: BookA,
      tone: "success" as const,
      title: "Kosakata",
      desc: "Simpan kata baru — arti, IPA, contoh kalimat, dan pelafalan terisi otomatis.",
      tags: ["Arti & IPA", "Pelafalan", "Review kartu"],
      cta: "Tambah kata",
    },
    {
      href: "/modul-ajar",
      icon: NotebookPen,
      tone: "sun" as const,
      title: "Modul Ajar",
      desc: "Susun modul ajar Kurikulum Merdeka untuk microteaching dan PPL, siap diunduh.",
      tags: ["Calon guru", "Kurikulum Merdeka"],
      cta: "Buat modul",
    },
  ];

  return (
    <>
      <PageHeader title="English Lab" description="Latih bahasa Inggris untuk kuliah, TOEFL/IELTS, dan karier — dinilai AI dalam hitungan detik." />

      {/* Statistik */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={cn(panel, "flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-3.5")}>
            <IconChip tone={s.tone}>
              <s.icon className="size-5" />
            </IconChip>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase leading-snug tracking-[0.08em] text-muted sm:truncate">{s.label}</p>
              <p className="text-xl font-bold">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Pengingat review kosakata */}
      {dueVocab > 0 && (
        <Link
          href="/vocab"
          className="lift mt-4 flex flex-col gap-3 rounded-3xl border-2 border-primary/30 bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
              <BookA className="size-5" />
            </span>
            <div>
              <p className="font-semibold">{dueVocab} kata siap direview</p>
              <p className="text-sm text-muted">Review sebentar supaya kosakatamu tidak lupa.</p>
            </div>
          </div>
          <span className="btn-3d flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary">
            Review sekarang <ArrowRight className="size-4" />
          </span>
        </Link>
      )}

      {/* Alat latihan */}
      <h2 className="mb-4 mt-8 text-xl font-bold">Mau latihan apa hari ini?</h2>
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
        {tools.map((t) => (
          <Link key={t.href} href={t.href} className={cn(panel, "lift group flex flex-col p-5 sm:p-6")}>
            <div className="flex items-start gap-4">
              <IconChip tone={t.tone} className="size-12">
                <t.icon className="size-[22px]" />
              </IconChip>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold leading-tight">{t.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{t.desc}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {t.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-raised px-2.5 py-1 text-xs font-medium text-muted">
                  {tag}
                </span>
              ))}
            </div>
            <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-primary">
              {t.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>

      {/* Riwayat */}
      <h2 className="mb-4 mt-8 text-xl font-bold">Latihan terakhir</h2>
      {recent.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-line p-8 text-center text-sm text-muted">
          Belum ada latihan. Coba mulai dari <b className="text-ink">Speaking</b> atau <b className="text-ink">Cek Tulisan</b> di atas.
        </div>
      ) : (
        <div className={cn(panel, "divide-y divide-line overflow-hidden")}>
          {recent.map((r) => (
            <Link key={r.id} href={r.href} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-raised sm:gap-4 sm:px-5">
              <IconChip tone={r.kind === "Speaking" ? "primary" : "info"} className="size-10">
                {r.kind === "Speaking" ? <Mic className="size-[18px]" /> : <PenLine className="size-[18px]" />}
              </IconChip>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{r.title}</p>
                <p className="text-xs text-muted">
                  {r.kind} · {timeAgo(r.at)}
                </p>
              </div>
              {r.score && <span className="shrink-0 rounded-full bg-sun-soft px-2.5 py-1 text-xs font-semibold text-sun">{r.score}</span>}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
