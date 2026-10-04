import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { ArrowLeft, BookA, FileText, Target } from "lucide-react";
import { ChatIcon, DokumenIcon, ExportIcon, FlashcardsIcon, KuisIcon, MindMapIcon } from "@/components/NoteIcons";
import { loadMaterial } from "@/lib/material";
import { cn } from "@/lib/utils";
import { briefText, isBrief, splitChapters, wordCount } from "@/lib/chapters";
import { publicProcessError, shortenOverview } from "@/lib/study";
import { StatusPoller } from "@/components/StatusPoller";
import { MaterialActions } from "./MaterialActions";
import { ErrorRetry } from "./ErrorRetry";
import { LeadText } from "./LeadText";
import { ChapterList } from "./ChapterList";
import { courseNames } from "@/lib/courses";
import { STUDY_CARDS } from "@/lib/flashcards";
import { Flashcard } from "@/models/Flashcard";

// Tautan lama `?tab=` (sebelum tiap bagian punya halaman sendiri)
const OLD_TABS = ["flashcard", "kuis", "tutor", "prediksi"];

/** HP: ubin ikon di atas label (4 per baris, hemat tempat); tablet & desktop: pil seperti pelajarin.ai. */
const pill =
  "lift btn-3d-line relative flex h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-line bg-card px-1 text-[11.5px] font-bold leading-tight text-ink sm:inline-flex sm:h-11 sm:shrink-0 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:text-sm sm:pointer-coarse:h-[46px]";

export default async function MaterialPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  if (tab && OLD_TABS.includes(tab)) redirect(`/materi/${id}/${tab}`);
  const { user, m } = await loadMaterial(id, { ready: false });

  const back = (
    <Link href="/dashboard" className="no-print mb-3 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink sm:mb-5 pointer-coarse:min-h-[44px]">
      <ArrowLeft className="size-4" /> Kembali ke Dashboard
    </Link>
  );
  if (m.status !== "ready") {
    return (
      <>
        {back}
        <h1 className="mb-6 text-[26px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[30px]">{m.title}</h1>
        {m.status === "processing" ? <StatusPoller id={id} /> : <ErrorRetry id={id} error={publicProcessError(m.error)} />}
      </>
    );
  }

  const { intro, chapters } = splitChapters(m.summary);
  // Deskripsi dibuat singkat (satu kalimat) supaya daftar bab langsung terlihat. Pengantar lama yang panjang
  // diringkas AI di latar (sekali), sementara ini tampil kalimat pertamanya saja.
  const lead = briefText(intro) || briefText(chapters[0]?.body ?? "");
  if (!isBrief(intro) && chapters.length) after(() => shortenOverview(id));
  const [due, cards, subjects] = await Promise.all([
    Flashcard.countDocuments({ materialId: id, userId: user._id, ...STUDY_CARDS, dueAt: { $lte: new Date() } }),
    Flashcard.countDocuments({ materialId: id, userId: user._id, ...STUDY_CARDS }),
    courseNames(user._id),
  ]);
  const titles = chapters.map((c) => c.title);
  const date = new Date(m.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

  const actions = [
    // Urutan sama dengan menu Materi di sidebar (MATERIAL_NAV); Dokumen terakhir
    { href: `/materi/${id}/mindmap`, label: "Mind Map", icon: MindMapIcon },
    { href: `/materi/${id}/istilah`, label: "Istilah", icon: BookA },
    { href: `/materi/${id}/tutor`, label: "Chat", icon: ChatIcon },
    { href: `/materi/${id}/flashcard`, label: "Flashcards", icon: FlashcardsIcon, count: due },
    { href: `/materi/${id}/kuis`, label: "Kuis", icon: KuisIcon },
    { href: `/materi/${id}/prediksi`, label: "Soal Ujian", icon: Target },
    { href: `/materi/${id}/ringkasan`, label: "Ringkasan", icon: FileText },
    { href: `/materi/${id}/dokumen`, label: "Dokumen", icon: DokumenIcon },
    { href: `/materi/${id}/cetak`, label: "Ekspor PDF", icon: ExportIcon, desktop: true },
  ];

  return (
    <div className="mx-auto max-w-[1040px]">
      {back}

      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap gap-2">
          {m.subject && (
            <span className="max-w-full truncate rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{m.subject}</span>
          )}
          <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs font-semibold text-muted">{chapters.length} bab</span>
        </div>
        <time dateTime={new Date(m.createdAt).toISOString()} className="shrink-0 text-xs text-muted">{date}</time>
      </div>

      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[22px] font-bold leading-tight [overflow-wrap:anywhere] sm:text-[32px]">{m.title}</h1>
        <MaterialActions id={id} title={m.title} subject={m.subject ?? ""} subjects={subjects} chapters={titles} cards={cards} />
      </div>
      {lead && <LeadText text={lead} />}

      {/* HP: kisi 4 kolom (satu baris geser & pil berbaris-baris dianggap sulit/boros tempat); layar lebih lebar: pil membungkus */}
      <div className="stagger no-print mt-4 grid grid-cols-4 gap-x-2 gap-y-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:gap-x-2.5 sm:gap-y-3">
        {actions.map((a) => {
          const body = (
            <>
              {/* Ikon sewarna teks (putih di mode gelap) seperti pelajarin.ai, bukan oranye */}
              <a.icon className="size-5 shrink-0 text-ink sm:size-[18px]" strokeWidth={2} />
              <span className="max-w-full truncate">{a.label}</span>
              {!!a.count && (
                <span
                  className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-on-primary sm:static"
                  title={`${a.count} kartu jatuh tempo`}
                >
                  {a.count}
                </span>
              )}
            </>
          );
          return (
            <Link key={a.href} href={a.href} className={cn(pill, "desktop" in a && a.desktop && "max-sm:hidden")}>{body}</Link>
          );
        })}
      </div>

      <ChapterList id={id} titles={titles} words={chapters.map((c) => wordCount(c.body))} read={m.readChapters ?? []} />
    </div>
  );
}
