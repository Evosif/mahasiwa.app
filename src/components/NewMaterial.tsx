"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpToLine, FileText, Image as ImageIcon, Sparkles, Type, X } from "lucide-react";
import { api, upload } from "@/lib/fetcher";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES, MAX_UPLOAD_MB } from "@/lib/limits";
import { youtubeId, youtubeThumb } from "@/lib/youtube";
import { NOTE_LANGUAGES, NOTE_MODES, NOTE_TONES, type NoteSettings } from "@/lib/note-settings";
import { Modal, ModalActions } from "./Modal";
import { Button, ErrorText, Input, Textarea } from "./ui";
import { Dropdown } from "./Dropdown";
import { CourseSelect } from "./CourseSelect";
import { FileFilledIcon, YouTubeIcon } from "./NoteIcons";

type Kind = "doc" | "photo" | "youtube" | "text";
type Step = "source" | "pick" | "settings" | "processing";

const SOURCES = [
  { kind: "doc", label: "Dokumen", desc: "PDF, DOCX, PPTX, TXT", icon: FileText },
  { kind: "photo", label: "Foto Catatan", desc: "JPG, PNG, scan papan tulis", icon: ImageIcon },
  { kind: "youtube", label: "YouTube", desc: "Tautan video kuliah", icon: YouTubeIcon },
  { kind: "text", label: "Tempel Teks", desc: "Catatan atau artikel", icon: Type },
] as const;

const FILE_KINDS: Record<"doc" | "photo", { exts: string[]; hint: string; drop: string }> = {
  doc: { exts: [".pdf", ".docx", ".pptx", ".txt", ".md"], hint: "PDF, DOCX, PPTX, TXT", drop: "Tarik & lepas dokumen di sini" },
  photo: { exts: [".png", ".jpg", ".jpeg", ".webp", ".avif"], hint: "JPG, PNG, WEBP", drop: "Tarik & lepas foto di sini" },
};
const MIN_TEXT = 100;
const DEFAULT_SETTINGS: NoteSettings = { mode: "standar", tone: "santai", language: "id" };

// Mengikuti pelajarin.ai: kolom bertepi tebal di atas panel kaca, label kecil kapital.
const fieldLabel = "mb-2 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted";
const field = "h-12 rounded-2xl border-2 border-line bg-paper/60 px-4 text-sm";

const extOf = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();

function heading(step: Step, kind: Kind) {
  if (step === "source") return { title: "Buat Materi Baru", desc: "Pilih sumber materi yang ingin diolah AI" };
  if (step === "settings") return { title: "Atur Catatan", desc: "Pilih mata kuliah dan preferensi gaya catatan. Pilihan awal mengikuti profil belajarmu." };
  if (step === "processing") return { title: "Memproses Catatan", desc: "Catatan kamu sedang dibuat. Jangan tutup tab ini." };
  if (kind === "text") return { title: "Tempel Teks", desc: "Tempel catatan kuliah, artikel, atau isi materi" };
  if (kind === "photo") return { title: "Pilih Foto", desc: "Tarik foto catatan ke area di bawah atau klik untuk pilih" };
  if (kind === "youtube") return { title: "Tautan YouTube", desc: "Transkrip video diambil, lalu disusun jadi catatan bab" };
  return { title: "Pilih Materi", desc: "Tarik file ke area di bawah atau klik untuk pilih" };
}

/**
 * Tombol "Materi Baru" + popup bertahap seperti pelajarin.ai:
 * pilih sumber → pilih file (bisa beberapa, digabung jadi satu materi) / tautan YouTube / tempel teks → atur catatan → memproses.
 * `subject` = mata kuliah yang langsung terpilih.
 */
export function NewMaterialButton({ className, children, subject }: { className?: string; children: React.ReactNode; subject?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("source");
  const [kind, setKind] = useState<Kind>("doc");
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [drag, setDrag] = useState(false);
  const [courses, setCourses] = useState<string[]>([]);
  const [course, setCourse] = useState(subject ?? "");
  const [defaults, setDefaults] = useState<NoteSettings>(DEFAULT_SETTINGS);
  const [settings, setSettings] = useState<NoteSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  // Judul video untuk pratinjau tautan YouTube (ambil dari server; kosong = tampilkan judul standar)
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);

  // Daftar mata kuliah + pilihan awal "Atur Catatan" dari profil onboarding (referensi personal)
  useEffect(() => {
    if (!open) return;
    let live = true;
    api<{ courses: string[]; defaults: NoteSettings }>("/api/materials/options")
      .then((r) => {
        if (!live) return;
        setCourses(r.courses);
        setDefaults(r.defaults);
        setSettings(r.defaults);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open]);

  function start() {
    setStep("source");
    setFiles([]);
    setText("");
    setLink("");
    setCourse(subject ?? "");
    setSettings(defaults);
    setError("");
    setOpen(true);
  }

  function addFiles(list: FileList | null) {
    if (!list || kind === "text" || kind === "youtube") return;
    setError("");
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!FILE_KINDS[kind].exts.includes(extOf(f.name))) {
        setError(`Format "${f.name}" tidak didukung. Gunakan ${FILE_KINDS[kind].hint}.`);
        continue;
      }
      if (f.size > MAX_UPLOAD_BYTES) {
        setError(`"${f.name}" melebihi ${MAX_UPLOAD_MB} MB`);
        continue;
      }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (next.length >= MAX_UPLOAD_FILES) {
        setError(`Maksimal ${MAX_UPLOAD_FILES} file untuk satu materi`);
        break;
      }
      next.push(f);
    }
    setFiles(next);
  }

  async function create() {
    const form = new FormData();
    if (kind === "text") form.set("text", text);
    else if (kind === "youtube") form.set("youtube", link.trim());
    else files.forEach((f) => form.append("files", f));
    form.set("subject", course.trim());
    form.set("mode", settings.mode);
    form.set("tone", settings.tone);
    form.set("language", settings.language);
    setError("");
    setProgress(kind === "text" || kind === "youtube" ? 1 : 0);
    setStep("processing");
    try {
      const { id } = await upload<{ id: string }>("/api/materials", form, setProgress);
      router.push(`/materi/${id}`);
      setOpen(false);
    } catch (err) {
      setError((err as Error).message);
      // Gagal ambil transkrip → kembali ke kolom tautan supaya bisa ganti video
      setStep(kind === "youtube" ? "pick" : "settings");
    }
  }

  const head = heading(step, kind);
  const back = (
    <>
      <ArrowLeft className="size-4" /> Kembali
    </>
  );
  const textLength = text.trim().length;
  const videoId = youtubeId(link);
  // Begitu tautannya valid, langsung ambil judul videonya (tanpa jeda: owner menilai judul muncul terlalu lama).
  // Saat masih memuat, tampilan memakai kerangka (lihat di bawah), bukan teks yang kemudian berganti sendiri.
  useEffect(() => {
    if (!open || !videoId) return;
    const ctl = new AbortController();
    fetch(`/api/youtube/preview?id=${videoId}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setVideo({ id: videoId, title: typeof d?.title === "string" ? d.title : "" }))
      .catch((err) => {
        if (err?.name !== "AbortError") setVideo({ id: videoId, title: "" });
      });
    return () => ctl.abort();
  }, [open, videoId]);
  const videoLoading = !!videoId && video?.id !== videoId;
  const canNext = kind === "text" ? textLength >= MIN_TEXT : kind === "youtube" ? !!videoId : files.length > 0;
  const next = () => {
    setError("");
    setStep("settings");
  };

  return (
    <>
      <button type="button" className={className} onClick={start}>
        {children}
      </button>

      {open && (
        <Modal className="sm:max-w-[560px]" title={head.title} description={head.desc} onClose={() => setOpen(false)} locked={step === "processing"}>
          {step === "source" && (
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
              {SOURCES.map((s) => {
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      if (s.kind !== kind) setFiles([]);
                      setKind(s.kind);
                      setError("");
                      setStep("pick");
                    }}
                    className="flex flex-col items-center rounded-2xl border-2 border-line bg-paper/60 px-3 py-4 text-center transition-colors hover:border-primary/55 sm:py-5"
                  >
                    <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
                      <s.icon className="size-5" />
                    </span>
                    <span className="mt-2.5 text-[15px] font-semibold">{s.label}</span>
                    <span className="mt-0.5 text-xs text-muted">{s.desc}</span>
                  </button>
                );
              })}
            </div>
          )}

          {step === "pick" && (
            <>
              <div className="mt-5">
                {kind === "text" ? (
                  <>
                    <Textarea rows={7} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Tempel catatan kuliah, artikel, atau isi materi di sini…" />
                    <p className="mt-2 text-xs text-muted">
                      {textLength < MIN_TEXT ? `Minimal ${MIN_TEXT} karakter (sekarang ${textLength}).` : `${formatNumber(textLength)} karakter`}
                    </p>
                  </>
                ) : kind === "youtube" ? (
                  <>
                    <label htmlFor="youtube-link" className={fieldLabel}>
                      Tautan video
                    </label>
                    <Input
                      id="youtube-link"
                      type="url"
                      inputMode="url"
                      autoFocus
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && canNext && next()}
                      placeholder="https://www.youtube.com/watch?v=…"
                      className="h-12 rounded-2xl border-2 bg-paper/60"
                    />
                    {videoId ? (
                      <div className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-line bg-paper/60 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element -- gambar mini dari YouTube */}
                        <img src={youtubeThumb(videoId)} alt="" className="aspect-video w-28 shrink-0 rounded-xl bg-raised object-cover" />
                        <div className="min-w-0">
                          {videoLoading ? (
                            <span className="mt-0.5 block h-4 w-4/5 animate-pulse rounded-full bg-raised" aria-label="Memuat judul video" />
                          ) : (
                            <p className="line-clamp-2 break-words text-sm font-semibold">
                              {video?.id === videoId && video.title ? video.title : "Video YouTube"}
                            </p>
                          )}
                          <p className="truncate text-xs text-muted">youtu.be/{videoId}</p>
                        </div>
                      </div>
                    ) : (
                      link.trim() && <p className="mt-2 text-xs text-danger">Tautan belum dikenali. Salin tautan dari tombol Bagikan di YouTube.</p>
                    )}
                    <p className="mt-3 text-xs text-muted">
                      Transkrip diambil dari subtitle video, termasuk subtitle otomatis. Video tanpa subtitle belum bisa dipakai.
                    </p>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => input.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDrag(true);
                      }}
                      onDragLeave={() => setDrag(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDrag(false);
                        addFiles(e.dataTransfer.files);
                      }}
                      className={cn(
                        "flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors sm:py-9",
                        drag ? "border-primary bg-primary-soft" : "border-line bg-paper/40 hover:border-primary/50",
                      )}
                    >
                      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
                        <ArrowUpToLine className="size-5" />
                      </span>
                      {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
                      <span className="mt-3 text-sm font-bold pointer-coarse:hidden">{FILE_KINDS[kind].drop}</span>
                      <span className="mt-0.5 text-sm text-muted pointer-coarse:hidden">atau klik untuk pilih file</span>
                      <span className="mt-3 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk pilih {kind === "photo" ? "foto" : "file"}</span>
                      <span className="mt-1 text-xs text-muted">
                        {FILE_KINDS[kind].hint} (maks {MAX_UPLOAD_MB}MB / file)
                      </span>
                    </button>
                    <input
                      ref={input}
                      type="file"
                      hidden
                      multiple
                      accept={FILE_KINDS[kind].exts.join(",")}
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    {files.length > 0 && (
                      <ul className="mt-4 space-y-2.5">
                        {files.map((f, i) => (
                          <li key={`${f.name}-${f.size}`} className="flex items-center gap-3 rounded-2xl border-2 border-line bg-paper/60 px-3 py-2.5 sm:px-3.5">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                              {kind === "photo" ? <ImageIcon className="size-[18px]" /> : <FileFilledIcon className="size-[18px]" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{f.name}</p>
                              <p className="text-xs text-muted">{formatBytes(f.size)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFiles((list) => list.filter((_, j) => j !== i))}
                              aria-label={`Hapus ${f.name}`}
                              className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:text-ink pointer-coarse:size-[44px]"
                            >
                              <X className="size-[18px]" strokeWidth={1.5} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-3 text-center text-xs text-muted">
                      {files.length} dari {MAX_UPLOAD_FILES} file
                    </p>
                  </>
                )}
              </div>
              {error && (
                <div className="mt-4">
                  <ErrorText>{error}</ErrorText>
                </div>
              )}
              <ModalActions cancelLabel={back} onCancel={() => setStep("source")}>
                <Button size="lg" disabled={!canNext} onClick={next}>
                  Lanjutkan <ArrowRight className="size-4" />
                </Button>
              </ModalActions>
            </>
          )}

          {step === "settings" && (
            <>
              <div className="mt-5 space-y-5">
                <div>
                  <span className={fieldLabel}>
                    Mata kuliah <span className="text-danger">*</span>
                  </span>
                  <CourseSelect required size="lg" courses={courses} value={course} onChange={setCourse} />
                </div>
                <div>
                  <span className={fieldLabel}>Mode belajar</span>
                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                    {NOTE_MODES.map((m) => {
                      const on = settings.mode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setSettings((s) => ({ ...s, mode: m.key }))}
                          className={cn(
                            "min-w-0 rounded-2xl border-2 px-3 py-2.5 text-left transition-colors sm:px-3.5 sm:py-3",
                            on ? "border-primary bg-primary-soft" : "border-line bg-paper/60 hover:border-primary/50",
                          )}
                        >
                          <span className={cn("block text-sm font-bold", on && "text-primary")}>{m.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-muted sm:text-xs">{m.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
                  <div>
                    <span className={fieldLabel}>Gaya penulisan</span>
                    <Dropdown
                      aria-label="Gaya penulisan"
                      value={settings.tone}
                      onChange={(tone) => setSettings((s) => ({ ...s, tone }))}
                      options={NOTE_TONES.map((t) => ({ value: t.key, label: t.label }))}
                      className={field}
                    />
                  </div>
                  <div>
                    <span className={fieldLabel}>Bahasa</span>
                    <Dropdown
                      aria-label="Bahasa catatan"
                      value={settings.language}
                      onChange={(language) => setSettings((s) => ({ ...s, language }))}
                      options={NOTE_LANGUAGES.map((l) => ({ value: l.key, label: l.label }))}
                      className={field}
                    />
                  </div>
                </div>
              </div>
              {error && (
                <div className="mt-4">
                  <ErrorText>{error}</ErrorText>
                </div>
              )}
              <ModalActions cancelLabel={back} onCancel={() => setStep("pick")}>
                <Button size="lg" disabled={!course.trim()} onClick={create}>
                  <Sparkles className="size-4" /> Buat Catatan
                </Button>
              </ModalActions>
            </>
          )}

          {step === "processing" && (
            <div role="status" className="flex flex-col items-center py-8 text-center">
              <span className="size-16 animate-spin rounded-full border-4 border-raised border-t-primary" aria-hidden />
              <p className="mt-5 font-semibold">
                {progress < 1
                  ? `Mengunggah… ${Math.round(progress * 100)}%`
                  : kind === "youtube"
                    ? "Mengambil transkrip video…"
                    : "Membaca isi materi… ini bisa butuh beberapa menit"}
              </p>
              {progress < 1 && (
                <div className="mt-3 h-1.5 w-56 max-w-full overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
