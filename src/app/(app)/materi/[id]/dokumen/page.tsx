import Link from "next/link";
import path from "node:path";
import { Download, ExternalLink } from "lucide-react";
import { loadMaterial } from "@/lib/material";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { docxHtml, textContent, viewKind, type ViewKind } from "@/lib/doc-view";
import { durationLabel, youtubeEmbed, youtubeUrl } from "@/lib/youtube";
import { loadDeck, type Deck } from "@/lib/pptx";
import { OFFICE_MAX_BYTES, officeViewerUrl, publicOrigin } from "@/lib/office-viewer";
import { EmptyState } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { FileFilledIcon, YouTubeIcon } from "@/components/NoteIcons";
import { Material } from "@/models/Material";
import { SectionHeader } from "../SectionHeader";
import { SlideViewer } from "./SlideViewer";

export const metadata = { title: "Dokumen" };

const TONE: Record<ViewKind, string> = {
  pdf: "bg-danger-soft text-danger",
  slides: "bg-sun-soft text-sun",
  docx: "bg-info-soft text-info",
  image: "bg-success-soft text-success",
  audio: "bg-primary-soft text-primary",
  text: "bg-raised text-muted",
  other: "bg-raised text-muted",
};
const btn =
  "inline-flex h-10 items-center gap-2 rounded-full border-2 border-line bg-card px-4 text-sm font-semibold transition-colors hover:border-primary/50 pointer-coarse:h-11";
const frame = "h-[78dvh] min-h-[420px] w-full rounded-3xl border-2 border-line bg-white";

function sizeLabel(bytes?: number | null) {
  if (!bytes) return "";
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Dokumen DOCX di iframe tanpa skrip (sandbox), bergaya kertas putih. */
function docxPage(html: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#fff;color:#1f2937;font:16px/1.65 Georgia,"Times New Roman",serif}
main{max-width:780px;margin:0 auto;padding:40px 28px}
h1,h2,h3,h4{font-family:Calibri,Arial,sans-serif;line-height:1.3;color:#111827}
img{max-width:100%;height:auto}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d1d5db;padding:6px 8px;vertical-align:top}
a{color:#b94308}
</style></head><body><main>${html}</main></body></html>`;
}

/**
 * Dokumen materi seperti pelajarin.ai: kartu file sumber di kiri (jenis, ukuran, tanggal), penampil di kanan.
 * PDF & foto tampil langsung, DOCX/PPTX lewat penampil Microsoft Office (seperti pelajarin.ai; `src/lib/office-viewer.ts`)
 * dengan cadangan penampil bawaan (PPTX per slide `src/lib/pptx.ts`, DOCX lewat mammoth) di localhost / file > 10 MB,
 * rekaman bisa diputar, TXT/MD dibaca; materi YouTube menampilkan videonya + transkrip, teks tempelan menampilkan teks itu.
 */
export default async function MaterialDocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ f?: string }> }) {
  const { id } = await params;
  const { f } = await searchParams;
  const { user, m } = await loadMaterial(id);
  track(user._id, "buka:dokumen");
  const files = (m.files?.length ? m.files : m.filePath ? [{ name: m.fileName, path: m.filePath, size: m.size }] : []) as {
    name?: string | null;
    path?: string | null;
    size?: number | null;
  }[];
  const index = Math.min(Math.max(0, Number(f) || 0), Math.max(0, files.length - 1));
  const file = files[index];
  const kind: ViewKind = file?.path ? viewKind(file.path) : "text";
  const src = `/api/files/${id}${index ? `?f=${index}` : ""}`;
  const yt = m.youtube?.videoId ? m.youtube : null;
  // DOCX/PPTX: penampil Microsoft Office bila aplikasi bisa dijangkau dari internet (bukan localhost) & file ≤ 10 MB
  const officeKind = !!file?.path && (kind === "docx" || kind === "slides");
  const origin = officeKind && (file.size ?? 0) <= OFFICE_MAX_BYTES ? await publicOrigin() : null;
  const officeName = file?.path ? (file.name && path.extname(file.name) ? file.name : `materi${path.extname(file.path)}`) : "";
  const office = origin ? officeViewerUrl(origin, id, index, officeName) : null;
  const date = new Date(m.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

  // Data penampil dimuat di server (gagal → pratinjau tidak tersedia, tombol Buka/Unduh tetap ada)
  let text: string | null = null;
  let deck: Deck | null = null;
  let html: string | null = null;
  try {
    if (!file?.path) text = (await Material.findById(id).select("text").lean())?.text || "Teks materi kosong.";
    else if (office) {
      // ditampilkan Microsoft Office
    } else if (kind === "slides") deck = await loadDeck(file.path);
    else if (kind === "docx") html = docxPage(await docxHtml(file.path));
    else if (kind === "text") text = await textContent(file.path);
  } catch (err) {
    console.error("dokumen", err);
  }
  const markdown = !!file?.path && path.extname(file.path).toLowerCase() === ".md";
  const textBox = "max-h-[78dvh] overflow-y-auto rounded-3xl border-2 border-line bg-card p-5 sm:p-7";

  const viewer =
    yt ? (
      <div className="space-y-4">
        <div className="aspect-video overflow-hidden rounded-3xl border-2 border-line bg-black">
          <iframe
            src={youtubeEmbed(yt.videoId!)}
            title={yt.title ?? "Video YouTube"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="size-full"
          />
        </div>
        <div className="max-h-[60dvh] overflow-y-auto rounded-3xl border-2 border-line bg-card p-5 sm:p-7">
          <h2 className="text-base font-bold">Transkrip</h2>
          <p className="mt-0.5 text-xs text-muted">
            {yt.auto ? "Dari subtitle otomatis YouTube, jadi bisa ada kata yang salah dengar." : "Dari subtitle video."}
          </p>
          <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">{text}</p>
        </div>
      </div>
    ) : text !== null ? (
      <div className={textBox}>{markdown ? <Markdown>{text}</Markdown> : <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{text}</p>}</div>
    ) : kind === "pdf" ? (
      <iframe key={src} src={src} title={file?.name ?? "Dokumen"} className={frame} />
    ) : office ? (
      <iframe key={office} src={office} title={file?.name ?? "Dokumen"} allowFullScreen className={frame} />
    ) : deck ? (
      <SlideViewer deck={deck} mediaBase={`/api/files/${id}/media?f=${index}&p=`} />
    ) : html ? (
      <iframe key={src} title={file?.name ?? "Dokumen"} sandbox="" srcDoc={html} className={frame} />
    ) : kind === "image" ? (
      // eslint-disable-next-line @next/next/no-img-element -- file privat lewat API (bukan aset statis)
      <img src={src} alt={file?.name ?? "Foto materi"} className="mx-auto max-h-[80dvh] rounded-3xl border-2 border-line bg-card object-contain" />
    ) : kind === "audio" ? (
      <div className="rounded-3xl border-2 border-line bg-card p-5">
        <audio key={src} src={src} controls preload="metadata" className="w-full" />
        <p className="mt-3 text-sm text-muted">Rekaman ini sudah diubah jadi teks dan disusun menjadi catatan bab.</p>
      </div>
    ) : (
      <EmptyState pose="think" title={file?.name ?? "Dokumen"}>
        Pratinjau belum bisa ditampilkan untuk file ini. Buka atau unduh untuk melihat isinya.
      </EmptyState>
    );

  return (
    <div className="mx-auto max-w-[1200px]">
      <SectionHeader id={id} material={m.title} title="Dokumen" description="Materi sumber yang dipakai untuk catatan ini." />
      <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
        <ul aria-label="File materi" className="stagger space-y-3">
          {files.length ? (
            files.map((x, i) => {
              const k = x.path ? viewKind(x.path) : "other";
              const ext = path.extname(x.path ?? x.name ?? "").slice(1).toUpperCase();
              const on = i === index;
              return (
                <li key={i}>
                  <Link
                    href={`/materi/${id}/dokumen${i ? `?f=${i}` : ""}`}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3.5 rounded-3xl border-2 p-4 transition-colors",
                      on ? "border-primary bg-primary-soft" : "border-line bg-card hover:border-primary/50",
                    )}
                  >
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", TONE[k])}>
                      <FileFilledIcon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                        {[ext, sizeLabel(x.size)].filter(Boolean).join(" · ")}
                      </span>
                      <span className="block truncate font-bold" title={x.name ?? ""}>
                        {x.name ?? `File ${i + 1}`}
                      </span>
                      <span className="block text-xs text-muted">{date}</span>
                    </span>
                  </Link>
                </li>
              );
            })
          ) : yt ? (
            <li className="flex items-center gap-3.5 rounded-3xl border-2 border-primary bg-primary-soft p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-danger-soft text-danger">
                <YouTubeIcon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  {["YouTube", durationLabel(yt.seconds)].filter(Boolean).join(" · ")}
                </span>
                <span className="line-clamp-2 font-bold" title={yt.title ?? ""}>
                  {yt.title ?? "Video YouTube"}
                </span>
                <span className="block truncate text-xs text-muted">{[yt.channel, date].filter(Boolean).join(" · ")}</span>
              </span>
            </li>
          ) : (
            <li className="flex items-center gap-3.5 rounded-3xl border-2 border-primary bg-primary-soft p-4">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", TONE.text)}>
                <FileFilledIcon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Teks</span>
                <span className="block font-bold">Teks yang ditempel</span>
                <span className="block text-xs text-muted">{date}</span>
              </span>
            </li>
          )}
        </ul>

        <section aria-label="Pratinjau" className="min-w-0">
          {viewer}
          {officeKind && !office && process.env.NODE_ENV !== "production" && (
            <p className="no-print mt-2 text-xs text-muted">
              Mode pengembangan: penampil Microsoft Office hanya aktif bila aplikasi dibuka lewat alamat publik (bukan localhost) atau{" "}
              <code>APP_URL</code> diisi, dan file ≤ 10 MB. Sementara memakai penampil bawaan.
            </p>
          )}
          {yt && (
            <div className="no-print mt-3 flex flex-wrap justify-end gap-2">
              <a href={youtubeUrl(yt.videoId!)} target="_blank" rel="noopener noreferrer" className={btn}>
                <ExternalLink className="size-4 text-primary" /> Buka di YouTube
              </a>
            </div>
          )}
          {file?.path && (
            <div className="no-print mt-3 flex flex-wrap justify-end gap-2">
              <a href={origin ? officeViewerUrl(origin, id, index, officeName, "view") : src} target="_blank" rel="noopener" className={btn}>
                <ExternalLink className="size-4 text-primary" /> Buka di tab baru
              </a>
              <a href={src} download={file.name ?? true} className={btn}>
                <Download className="size-4 text-primary" /> Unduh
              </a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
