"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { api, upload } from "@/lib/fetcher";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES, MAX_UPLOAD_MB } from "@/lib/limits";
import { youtubeId, youtubeThumb } from "@/lib/youtube";
import type { NoteSettings } from "@/lib/note-settings";
import { pickCourse, readLastCourse, rememberCourse } from "@/lib/last-course";
import { Modal, ModalActions } from "./Modal";
import { Button, ErrorText, popupLabel, popupTextarea } from "./ui";
import { CourseSelect } from "./CourseSelect";
import { FlatIcon } from "./FlatIcon";
import { MahaFlat } from "./MahaFlat";

// Satu kotak unggah untuk dokumen & foto sekaligus: pengguna tidak perlu memilih "Dokumen" atau "Foto" dulu.
const FILE_EXTS = [".pdf", ".docx", ".pptx", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp", ".avif"];
const MIN_TEXT = 100;
const DEFAULT_SETTINGS: NoteSettings = { mode: "standar", tone: "santai", language: "id" };

const extOf = (name: string) => name.slice(name.lastIndexOf(".")).toLowerCase();
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);
/** Teks yang bentuknya tautan (bukan sekadar kalimat) — hanya ini yang dicoba dibaca sebagai tautan YouTube. */
const looksLikeLink = (s: string) => !/\s/.test(s) && (/^https?:\/\//i.test(s) || /youtu\.?be/i.test(s));

/** Kolom teks tumbuh mengikuti isi (satu–dua baris saat kosong, mentok di 220px lalu bisa digulir).
 *  Scrollbar hanya muncul saat isi benar-benar melebihi batas tinggi. */
function fitTextarea(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  const next = Math.min(Math.max(el.scrollHeight, 56), 220);
  el.style.height = `${next}px`;
  el.style.overflowY = el.scrollHeight > 220 ? "auto" : "hidden";
}

/**
 * Tombol "Materi Baru" + satu popup ringkas: unggah file (dokumen/foto), tempel tautan YouTube, atau tempel teks
 * — semuanya di satu layar, sumber dikenali otomatis. Mata kuliah terisi cerdas (dari halaman mata kuliah,
 * terakhir dipakai, atau satu-satunya). Panjang catatan sudah dipilihkan dari profil.
 * `subject` = mata kuliah yang langsung terpilih.
 */
export function NewMaterialButton({ className, children, subject }: { className?: string; children: React.ReactNode; subject?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [courses, setCourses] = useState<string[]>([]);
  const [course, setCourse] = useState(subject ?? "");
  const [defaults, setDefaults] = useState<NoteSettings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Setelah beralih dari daftar file ke kolom teks, fokus pindah ke kolom teks begitu ia terpasang lagi
  const wantFocus = useRef(false);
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
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, subject]);

  function start() {
    setFiles([]);
    setText("");
    setCourse(subject ?? "");
    setError("");
    setProgress(0);
    setSubmitting(false);
    setVideo(null);
    setOpen(true);
  }

  const hasFiles = files.length > 0;
  const trimmed = text.trim();
  const linkLike = !hasFiles && trimmed.length > 0 && looksLikeLink(trimmed);
  const videoId = linkLike ? youtubeId(trimmed) : null;
  const textLength = trimmed.length;
  const canSubmit = !!course.trim() && (hasFiles || !!videoId || (!linkLike && textLength >= MIN_TEXT));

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
    if (!canSubmit || submitting) return;
    const form = new FormData();
    if (hasFiles) files.forEach((f) => form.append("files", f));
    else if (videoId) form.set("youtube", trimmed);
    else form.set("text", trimmed);
    form.set("subject", course.trim());
    // Panjang, gaya & bahasa catatan mengikuti profil onboarding (tidak ditanyakan di popup)
    form.set("mode", defaults.mode);
    form.set("tone", defaults.tone);
    form.set("language", defaults.language);
    setError("");
    setProgress(hasFiles ? 0 : 1);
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

  return (
    <>
      <button type="button" className={className} onClick={start}>
        {children}
      </button>

      {open && (
        <Modal
          className="sm:max-w-[520px]"
          title={submitting ? (progress < 1 ? "Mengunggah materi" : videoId ? "Mengambil transkrip video" : "Menyusun catatan") : "Materi Baru"}
          description={submitting ? undefined : "Taruh materi kuliahmu di sini — nanti AI bantu susun catatannya."}
          icon={<FlatIcon name="book" className="size-10" />}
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
          ) : (
            <>
              <div className="mt-5 space-y-4">
                {/* Unggah file: dokumen & foto sekaligus */}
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
                      onClick={() => input.current?.click()}
                      className={cn(
                        "flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-5 py-5 text-center transition-colors",
                        drag ? "border-primary bg-primary-soft" : "border-line bg-paper hover:border-primary/50",
                      )}
                    >
                      <FlatIcon name="upload" className="size-11" />
                      {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
                      <span className="mt-2.5 text-sm font-bold pointer-coarse:hidden">Taruh file kuliahmu di sini</span>
                      <span className="mt-0.5 text-[13px] text-muted pointer-coarse:hidden">atau klik untuk memilih dari perangkat</span>
                      <span className="mt-2.5 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk memilih file</span>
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

                {hasFiles ? (
                  <button
                    type="button"
                    onClick={() => {
                      wantFocus.current = true;
                      setFiles([]);
                      setError("");
                    }}
                    className="press block w-full rounded-xl py-1 text-center text-[13px] font-bold text-primary hover:underline"
                  >
                    Atau tempel tautan YouTube / teks
                  </button>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="h-px flex-1 bg-line" />
                      <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">atau</span>
                      <span className="h-px flex-1 bg-line" />
                    </div>

                    {/* Tautan YouTube atau teks: satu baris saat kosong, tumbuh mengikuti isi */}
                    <div>
                      <textarea
                        ref={(el) => {
                          textRef.current = el;
                          if (el && wantFocus.current) {
                            wantFocus.current = false;
                            el.focus();
                          }
                        }}
                        value={text}
                        onChange={(e) => {
                          setText(e.target.value);
                          fitTextarea(e.currentTarget);
                        }}
                        rows={1}
                        spellCheck={false}
                        aria-label="Tautan YouTube atau teks materi"
                        placeholder="Tempel tautan YouTube atau teks…"
                        className={cn(popupTextarea, "min-h-14 max-h-[220px] resize-none overflow-y-hidden")}
                      />
                      {videoId ? (
                        <>
                          <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-line bg-paper p-2.5">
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
                            Transkrip video diambil dari subtitle (termasuk otomatis). Video tanpa subtitle belum bisa dipakai.
                          </p>
                        </>
                      ) : linkLike ? (
                        <p className="mt-2 text-xs text-muted">Sepertinya tautan YouTube belum lengkap — coba salin ulang dari tombol Bagikan di YouTube.</p>
                      ) : textLength > 0 ? (
                        textLength < MIN_TEXT ? (
                          <p className="mt-2 text-xs text-muted">Teksnya masih pendek — tambahkan sedikit lagi ({textLength}/{MIN_TEXT}).</p>
                        ) : (
                          <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                            <Check className="size-3.5" strokeWidth={2.6} /> Siap dibuat ({formatNumber(textLength)} karakter)
                          </p>
                        )
                      ) : null}
                    </div>
                  </>
                )}

                {/* Mata kuliah: terisi cerdas bila bisa; tanpa tanda wajib yang menekan */}
                <div>
                  <span className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                    Mata kuliah
                    <span className="text-[11px] font-medium normal-case tracking-normal">bisa diubah nanti</span>
                  </span>
                  <CourseSelect required size="lg" courses={courses} value={course} onChange={setCourse} />
                </div>
              </div>

              {error && (
                <div className="mt-4">
                  <ErrorText>{error}</ErrorText>
                </div>
              )}
              {(hasFiles || trimmed) && !course.trim() && (
                <p className="mt-4 text-xs text-muted">
                  {courses.length === 0 ? "Tinggal tulis nama mata kuliahnya." : "Tinggal pilih mata kuliahnya."}
                </p>
              )}
              <ModalActions onCancel={() => setOpen(false)} disabled={submitting}>
                <Button type="submit" size="lg" disabled={!canSubmit}>
                  Buat Catatan
                </Button>
              </ModalActions>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
