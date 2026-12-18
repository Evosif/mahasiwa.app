"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Plus, X } from "lucide-react";
import { api, upload } from "@/lib/fetcher";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES, MAX_UPLOAD_MB } from "@/lib/limits";
import { youtubeId, youtubeThumb } from "@/lib/youtube";
import type { NoteSettings } from "@/lib/note-settings";
import { pickCourse, readLastCourse, rememberCourse } from "@/lib/last-course";
import { Modal, ModalActions } from "./Modal";
import { Button, ErrorText, popupField, popupLabel, popupTextarea } from "./ui";
import { CourseChips } from "./CourseChips";
import { FlatIcon, type FlatIconName } from "./FlatIcon";
import { MahaFlat } from "./MahaFlat";

// Satu kotak unggah untuk dokumen & foto sekaligus: pengguna tidak perlu memilih "Dokumen" atau "Foto" dulu.
const FILE_EXTS = [".pdf", ".docx", ".pptx", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp", ".avif"];
const MIN_TEXT = 100;
const DEFAULT_SETTINGS: NoteSettings = { mode: "standar", tone: "santai", language: "id" };

type Source = "file" | "video" | "text";

/** Pilihan sumber sebagai tiga kartu pastel lebar (pola chip moodboard redesign 2026-12-18). */
const SOURCES: { key: Source; label: string; desc: string; icon: FlatIconName; tint: string }[] = [
  { key: "file", label: "File", desc: "PDF, slide, foto", icon: "doc", tint: "bg-info-soft" },
  { key: "video", label: "YouTube", desc: "Tautan video", icon: "video", tint: "bg-danger-soft" },
  { key: "text", label: "Teks", desc: "Tulis atau tempel", icon: "text", tint: "bg-sun-soft" },
];

const extOf = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);

/** Kolom teks tumbuh mengikuti isi; scrollbar hanya muncul saat isi benar-benar melebihi batas tinggi. */
function fitTextarea(el: HTMLTextAreaElement, max = 220) {
  el.style.height = "auto";
  const next = Math.min(Math.max(el.scrollHeight, 140), max);
  el.style.height = `${next}px`;
  el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
}

/**
 * Tombol "Materi Baru" + popup bertanya ala kartu: Maha bertanya "Mau dibuatkan catatan dari apa?" lalu pengguna
 * mengetuk satu kartu sumber (File / YouTube / Teks). Setelah itu hanya kolom sumber itu yang muncul; mata kuliah
 * dipilih lewat chip (terisi cerdas dari halaman mata kuliah → terakhir dipakai → satu-satunya) dan bisa diganti
 * nanti. Panjang, gaya & bahasa catatan mengikuti profil belajarnya. `subject` = mata kuliah yang langsung terpilih.
 */
export function NewMaterialButton({ className, children, subject }: { className?: string; children: React.ReactNode; subject?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [drag, setDrag] = useState(false);
  const [courses, setCourses] = useState<string[] | null>(null);
  const [course, setCourse] = useState(subject ?? "");
  const [defaults, setDefaults] = useState<NoteSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Judul video untuk pratinjau tautan YouTube (diambil dari server; kosong = tampilkan judul standar)
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);

  // Daftar mata kuliah + pilihan awal panjang catatan dari profil onboarding
  useEffect(() => {
    if (!open) return;
    let live = true;
    api<{ courses: string[]; defaults: NoteSettings }>("/api/materials/options")
      .then((r) => {
        if (!live) return;
        setCourses(r.courses);
        setDefaults(r.defaults);
        setCourse((cur) => cur || pickCourse(subject, r.courses, readLastCourse()));
      })
      .catch(() => {
        if (live) setCourses([]);
      });
    return () => {
      live = false;
    };
  }, [open, subject]);

  function start() {
    setSource(null);
    setFiles([]);
    setText("");
    setLink("");
    setCourse(subject ?? "");
    setError("");
    setProgress(0);
    setSubmitting(false);
    setVideo(null);
    setOpen(true);
  }

  function pickSource(s: Source) {
    if (s !== source) {
      setFiles([]);
      setText("");
      setLink("");
      setError("");
      setVideo(null);
    }
    setSource(s);
  }

  const hasFiles = files.length > 0;
  const trimmedText = text.trim();
  const trimmedLink = link.trim();
  const videoId = source === "video" ? youtubeId(trimmedLink) : null;
  const textLength = trimmedText.length;
  const contentReady = source === "file" ? hasFiles : source === "video" ? !!videoId : source === "text" ? textLength >= MIN_TEXT : false;
  const canSubmit = !!course.trim() && contentReady;

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError("");
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!FILE_EXTS.includes(extOf(f.name))) {
        setError(`Format "${f.name}" tidak didukung. Gunakan PDF, DOCX, PPTX, TXT, MD, atau foto (JPG, PNG).`);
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

  // Begitu tautannya valid, langsung ambil judul videonya.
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

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || submitting || !source) return;
    const form = new FormData();
    if (source === "file") files.forEach((f) => form.append("files", f));
    else if (source === "video") form.set("youtube", trimmedLink);
    else form.set("text", trimmedText);
    form.set("subject", course.trim());
    // Panjang, gaya & bahasa catatan mengikuti profil onboarding (tidak ditanyakan di popup)
    form.set("mode", defaults.mode);
    form.set("tone", defaults.tone);
    form.set("language", defaults.language);
    setError("");
    setProgress(source === "file" ? 0 : 1);
    setSubmitting(true);
    try {
      const { id } = await upload<{ id: string }>("/api/materials", form, setProgress);
      rememberCourse(course);
      router.push(`/materi/${id}`);
      setOpen(false);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  const totalBytes = files.reduce((n, f) => n + f.size, 0);
  const chosen = SOURCES.find((s) => s.key === source);
  const pendingMsg =
    source && contentReady && !course.trim()
      ? (courses ?? []).length === 0
        ? "Tinggal tulis nama mata kuliahnya."
        : "Tinggal pilih mata kuliahnya."
      : null;
  // Saran lembut saat isi belum lengkap (tidak merah, tidak menyalahkan)
  const softHint =
    source === "text" && textLength > 0 && textLength < MIN_TEXT
      ? `Teksnya masih pendek — tambahkan sedikit lagi (${textLength}/${MIN_TEXT}).`
      : source === "video" && trimmedLink.length > 0 && !videoId
        ? "Sepertinya tautan YouTube belum lengkap — salin ulang dari tombol Bagikan di YouTube."
        : null;

  return (
    <>
      <button type="button" className={className} onClick={start}>
        {children}
      </button>

      {open && (
        <Modal
          className="sm:max-w-[540px]"
          title={submitting ? (progress < 1 ? "Mengunggah materi" : videoId ? "Mengambil transkrip video" : "Menyusun catatan") : "Materi Baru"}
          onClose={() => setOpen(false)}
          onSubmit={create}
          locked={submitting}
        >
          {submitting ? (
            <div role="status" className="mt-2 flex flex-col items-center pb-1 text-center">
              {progress < 1 ? (
                <>
                  <span className="grid size-24 place-items-center rounded-full bg-primary-soft">
                    <MahaFlat className="maha-wave w-[76px] translate-y-1" />
                  </span>
                  <p className="mt-4 font-bold">Mengunggah… {Math.round(progress * 100)}%</p>
                  <p className="mt-1 text-xs text-muted">Sebentar ya, file-nya sedang dikirim.</p>
                  <div className="mt-4 h-4 w-full max-w-xs overflow-hidden rounded-full bg-raised">
                    <div
                      className="meter-fill relative h-full rounded-full transition-[width]"
                      style={{ width: `${Math.max(Math.round(progress * 100), 6)}%`, background: "var(--flat-orange)" }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <span className="grid size-24 place-items-center rounded-full bg-primary-soft">
                    <MahaFlat className="maha-wave w-[76px] translate-y-1" />
                  </span>
                  <span className="mt-4 size-7 animate-spin rounded-full border-[3px] border-raised border-t-primary" aria-hidden />
                  <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
                    Santai saja, biasanya 1–2 menit. Halaman materi terbuka otomatis begitu selesai.
                  </p>
                </>
              )}
            </div>
          ) : !source ? (
            /* Kartu pertanyaan: Maha bertanya dalam huruf besar, jawabannya tiga kartu warna yang bisa diketuk */
            <>
              <div className="fade-up relative mt-5 overflow-hidden rounded-3xl bg-primary-soft px-5 pb-6 pt-6 sm:min-h-[152px] sm:pr-40">
                <div className="relative z-10 max-w-[60%] sm:max-w-none">
                  <p className="font-display text-[22px] font-bold leading-[1.15] text-ink sm:text-[26px]">
                    Mau dibuatkan catatan dari apa?
                  </p>
                  <p className="mt-1.5 text-[13px] leading-snug text-muted">Ketuk salah satu, sisanya kami bantu.</p>
                </div>
                <MahaFlat
                  pose="wave"
                  crop="closeup"
                  className="maha-wave pointer-events-none absolute -bottom-2 -right-2 w-[124px] sm:-right-1 sm:w-[156px]"
                />
              </div>
              <div className="stagger mt-3 grid grid-cols-3 gap-2.5">
                {SOURCES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => pickSource(s.key)}
                    className={cn(
                      "press flex min-h-[112px] flex-col items-center justify-center gap-1.5 rounded-3xl border-2 border-transparent px-2 py-4 text-center transition-colors hover:border-primary/50 sm:min-h-[124px]",
                      s.tint,
                    )}
                  >
                    <FlatIcon name={s.icon} className="icon-hop size-12" />
                    <span className="text-[15px] font-bold leading-tight text-ink">{s.label}</span>
                    <span className="text-[11.5px] leading-tight text-muted">{s.desc}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div key={source} className="fade-up">
              {/* Sumber terpilih + cara ganti */}
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", chosen?.tint)}>
                    <FlatIcon name={chosen?.icon ?? "doc"} className="size-5" />
                  </span>
                  <span className="truncate text-sm font-bold">{chosen?.label}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSource(null);
                    setError("");
                  }}
                  className="press inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full pl-1.5 pr-3 text-[13px] font-bold text-primary transition-colors hover:bg-primary-soft pointer-coarse:h-11"
                >
                  <ChevronLeft className="size-4" strokeWidth={2.4} /> Ganti sumber
                </button>
              </div>

              <div className="mt-3 space-y-4">
                {source === "file" && (
                  <div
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
                  >
                    {hasFiles ? (
                      <>
                        <ul className="space-y-2">
                          {files.map((f, i) => (
                            <li key={`${f.name}-${f.size}`} className="fade-up flex items-center gap-3 rounded-2xl border-2 border-line bg-paper px-3 py-2.5">
                              <FlatIcon name={isImage(f.name) ? "photo" : "doc"} className="size-9 shrink-0" />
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
                                <X className="size-[18px]" strokeWidth={1.6} />
                              </button>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          {files.length < MAX_UPLOAD_FILES ? (
                            <button
                              type="button"
                              onClick={() => input.current?.click()}
                              className={cn(
                                "press inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-dashed px-3.5 text-[13px] font-bold text-muted transition-colors hover:border-primary/60 hover:text-primary pointer-coarse:h-11",
                                drag && "border-primary bg-primary-soft text-primary",
                              )}
                            >
                              <Plus className="size-4" strokeWidth={2.2} /> Tambah file
                            </button>
                          ) : (
                            <span className="text-xs text-muted">Maksimal {MAX_UPLOAD_FILES} file</span>
                          )}
                          <span className="tabular shrink-0 text-xs text-muted">
                            {files.length} dari {MAX_UPLOAD_FILES} file · {formatBytes(totalBytes)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        autoFocus
                        onClick={() => input.current?.click()}
                        className={cn(
                          "flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors",
                          drag ? "border-primary bg-primary-soft" : "border-transparent bg-info-soft hover:border-primary/50",
                        )}
                      >
                        <FlatIcon name="upload" className="size-12" />
                        {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
                        <span className="mt-3 text-sm font-bold pointer-coarse:hidden">Taruh file kuliahmu di sini</span>
                        <span className="mt-0.5 text-[13px] text-muted pointer-coarse:hidden">atau klik untuk memilih dari perangkat</span>
                        <span className="mt-3 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk memilih file</span>
                        <span className="mt-1 text-xs text-muted">
                          PDF, DOCX, PPTX, TXT, atau foto · maks {MAX_UPLOAD_FILES} file ({MAX_UPLOAD_MB} MB/file)
                        </span>
                      </button>
                    )}
                    <input
                      ref={input}
                      type="file"
                      hidden
                      multiple
                      accept={FILE_EXTS.join(",")}
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </div>
                )}

                {source === "video" && (
                  <div>
                    <label htmlFor="yt-link" className={popupLabel}>
                      Tautan YouTube
                    </label>
                    <input
                      id="yt-link"
                      type="url"
                      inputMode="url"
                      autoComplete="off"
                      autoFocus
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      placeholder="Tempel tautan videonya di sini…"
                      className={popupField}
                    />
                    {videoId ? (
                      <>
                        <div className="fade-up mt-3 flex items-center gap-3 rounded-2xl border-2 border-line bg-paper p-2.5">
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
                        <p className="mt-2 text-xs text-muted">
                          Transkrip diambil dari subtitle video (termasuk otomatis). Video tanpa subtitle belum bisa dipakai.
                        </p>
                      </>
                    ) : (
                      softHint && <p className="mt-2 text-xs text-muted">{softHint}</p>
                    )}
                  </div>
                )}

                {source === "text" && (
                  <div>
                    <textarea
                      ref={(el) => {
                        if (el && !el.style.height) fitTextarea(el);
                      }}
                      autoFocus
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        fitTextarea(e.currentTarget);
                      }}
                      rows={1}
                      spellCheck={false}
                      aria-label="Teks materi"
                      placeholder="Tulis atau tempel materi kuliah di sini…"
                      className={cn(popupTextarea, "max-h-[260px] resize-none overflow-y-hidden")}
                    />
                    {textLength > 0 &&
                      (textLength < MIN_TEXT ? (
                        <p className="mt-2 text-xs text-muted">{softHint}</p>
                      ) : (
                        <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                          <Check className="size-3.5" strokeWidth={2.6} /> Siap dibuat ({formatNumber(textLength)} karakter)
                        </p>
                      ))}
                  </div>
                )}

                {/* Mata kuliah: chip yang bisa diketuk, sudah terisi cerdas bila bisa */}
                <div>
                  <span className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                    Masuk ke mata kuliah
                    <span className="text-[11px] font-medium normal-case tracking-normal">bisa diubah nanti</span>
                  </span>
                  <CourseChips courses={courses} value={course} onChange={setCourse} />
                </div>
              </div>

              {error && (
                <div className="mt-4">
                  <ErrorText>{error}</ErrorText>
                </div>
              )}
              {pendingMsg && <p className="mt-4 text-xs text-muted">{pendingMsg}</p>}
              <ModalActions onCancel={() => setOpen(false)} disabled={submitting}>
                <Button type="submit" size="lg" disabled={!canSubmit}>
                  Buat Catatan
                </Button>
              </ModalActions>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
