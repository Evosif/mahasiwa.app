"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { Button, ErrorText, popupField, popupLabel, popupTextarea } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { CourseChips } from "@/components/CourseChips";
import { FlatIcon } from "@/components/FlatIcon";
import { MahaFlat } from "@/components/MahaFlat";
import { api } from "@/lib/fetcher";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";
import { pickCourse, readLastCourse, rememberCourse } from "@/lib/last-course";
import { detectExamType, type ExamType } from "@/lib/exam-type";

const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif";
const MAX_FILES = 10;
/** Panjang minimal teks soal yang bisa diprediksi (sama dengan batas server). */
const MIN_TEXT = 50;
const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: "latihan", label: "Latihan" },
  { value: "kuis", label: "Kuis" },
  { value: "uts", label: "UTS" },
  { value: "uas", label: "UAS" },
];
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);

type Source = "file" | "text";
const SOURCES: { value: Source; label: string }[] = [
  { value: "file", label: "Unggah file" },
  { value: "text", label: "Tempel teks" },
];

/** Textarea tumbuh mengikuti isi, tanpa scrollbar sampai benar-benar melebihi batas. */
function fitTextarea(el: HTMLTextAreaElement, max = 220) {
  el.style.height = "auto";
  const next = Math.min(Math.max(el.scrollHeight, 140), max);
  el.style.height = `${next}px`;
  el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
}

const segment =
  "press h-10 rounded-xl text-[13px] font-bold transition-colors pointer-coarse:h-11 sm:text-sm";

/** Tombol yang membuka popup "Buat Prediksi": unggah soal ujian lama atau tempel teksnya, lalu AI memprediksi
 * soal berikutnya. `subject` = mata kuliah yang langsung terpilih (dari halaman mata kuliah). */
export function NewPredictionButton({ className, subject, children }: { className?: string; subject?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <PredictionForm subject={subject} onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * Popup "Buat Prediksi": formulir lugas — pilih sumber soal (Unggah file / Tempel teks), isi, lalu mata kuliah,
 * judul koleksi (opsional) dan jenis ujian (4 pilihan terlihat semua). Tidak ada field yang disembunyikan atau
 * ditukar-tukar; semua pilihan jujur sejak awal.
 */
function PredictionForm({ subject = "", onClose }: { subject?: string; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<Source>("file");
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState(subject);
  const [courses, setCourses] = useState<string[] | null>(null);
  const [examType, setExamType] = useState<ExamType>("latihan");
  const [typeTouched, setTypeTouched] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<{ courses: string[] }>("/api/courses")
      .then((r) => {
        setCourses(r.courses);
        // Mata kuliah terisi cerdas: dari halaman mata kuliah, terakhir dipakai, atau satu-satunya
        setCourse((cur) => cur || pickCourse(subject, r.courses, readLastCourse()));
      })
      .catch(() => setCourses([]));
  }, [subject]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError("");
    const next = [...files];
    for (const f of Array.from(list)) {
      if (f.size > MAX_UPLOAD_BYTES) {
        setError(`${f.name} melebihi ${MAX_UPLOAD_MB} MB`);
        continue;
      }
      if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f);
    }
    if (next.length > MAX_FILES) setError(`Maksimal ${MAX_FILES} file`);
    setFiles(next.slice(0, MAX_FILES));
  }

  const trimmedText = text.trim();
  const textLength = trimmedText.length;
  const hasFiles = files.length > 0;
  const contentReady = source === "file" ? hasFiles : textLength >= MIN_TEXT;
  const ready = !!course.trim() && contentReady;

  // Jenis ujian: pilihan pengguna diutamakan; kalau belum disentuh, ikuti petunjuk dari judul/file/teks (terlihat
  // di segmen, jadi tetap jujur — pengguna bisa langsung mengubahnya).
  const hinted = detectExamType(title, ...files.map((f) => f.name), source === "text" ? trimmedText.slice(0, 300) : "");
  const effectiveType = typeTouched ? examType : hinted;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || loading) return;
    setError("");
    const form = new FormData();
    if (title.trim()) form.set("title", title.trim());
    form.set("subject", course.trim());
    form.set("examType", effectiveType);
    if (source === "file") files.forEach((f) => form.append("files", f));
    else form.set("text", trimmedText);
    setLoading(true);
    try {
      const { id } = await api<{ id: string }>("/api/exam-predictions", { method: "POST", body: form });
      rememberCourse(course);
      router.push(`/ujian/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      onSubmit={onSubmit}
      locked={loading}
      className="sm:max-w-[520px]"
      title={loading ? "Membaca soal" : "Buat Prediksi"}
      icon={<FlatIcon name="exam" className="size-10" />}
    >
      {loading ? (
        <div role="status" className="mt-2 flex flex-col items-center pb-1 text-center">
          <span className="grid size-24 place-items-center rounded-full bg-primary-soft">
            <MahaFlat pose="exam" className="w-[76px] translate-y-1" />
          </span>
          <span className="mt-4 size-7 animate-spin rounded-full border-[3px] border-raised border-t-primary" aria-hidden />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            AI sedang mencari pola soal yang sering muncul. Halaman prediksi terbuka otomatis setelah selesai.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-4">
            {/* Sumber soal: pilih salah satu, jujur dari awal */}
            <div>
              <span className={popupLabel}>Soal ujian lama</span>
              <div role="radiogroup" aria-label="Sumber soal" className="grid grid-cols-2 gap-1 rounded-2xl bg-raised p-1">
                {SOURCES.map((s) => {
                  const on = source === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setSource(s.value);
                        setError("");
                      }}
                      className={cn(segment, on ? "bg-primary text-on-primary" : "text-muted hover:text-ink")}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {source === "file" ? (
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
                    <ul className="max-h-56 space-y-2 overflow-y-auto overscroll-contain">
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
                      {files.length < MAX_FILES ? (
                        <button
                          type="button"
                          onClick={() => inputRef.current?.click()}
                          className={cn(
                            "press inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-dashed px-3.5 text-[13px] font-bold text-muted transition-colors hover:border-primary/60 hover:text-primary pointer-coarse:h-11",
                            drag && "border-primary bg-primary-soft text-primary",
                          )}
                        >
                          <Plus className="size-4" strokeWidth={2.2} /> Tambah file
                        </button>
                      ) : (
                        <span className="text-xs text-muted">Maksimal {MAX_FILES} file</span>
                      )}
                      <span className="shrink-0 text-xs text-muted">{files.length} file siap</span>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className={cn(
                      "flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-5 py-6 text-center transition-colors",
                      drag ? "border-primary" : "border-line hover:border-primary/60",
                    )}
                  >
                    <FlatIcon name="upload" className="size-10" />
                    {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
                    <span className="mt-2.5 text-sm font-bold pointer-coarse:hidden">Tarik atau klik untuk memilih soal</span>
                    <span className="mt-2.5 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk memilih soal</span>
                    <span className="mt-1 text-xs text-muted">PDF, DOCX, TXT, JPG, PNG · maks {MAX_FILES} file</span>
                  </button>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  hidden
                  multiple
                  accept={ACCEPT}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
            ) : (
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
                  aria-label="Teks soal ujian"
                  placeholder="Tempel atau tulis soal ujiannya di sini…"
                  className={cn(popupTextarea, "max-h-[220px] resize-none overflow-y-hidden")}
                />
                {textLength > 0 && textLength < MIN_TEXT && (
                  <p className="mt-2 text-xs text-muted">
                    Teksnya masih pendek — tambahkan sedikit lagi ({textLength}/{MIN_TEXT}).
                  </p>
                )}
                {textLength >= MIN_TEXT && (
                  <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                    <Check className="size-3.5" strokeWidth={2.6} /> Siap dibuat ({formatNumber(textLength)} karakter)
                  </p>
                )}
              </div>
            )}

            <div>
              <span className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                Masuk ke mata kuliah
                <span className="text-[11px] font-medium normal-case tracking-normal">bisa diubah nanti</span>
              </span>
              <CourseChips courses={courses} value={course} onChange={setCourse} />
            </div>

            <div>
              <label htmlFor="pred-title" className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                Judul koleksi
                <span className="text-[11px] font-medium normal-case tracking-normal">boleh dikosongkan</span>
              </label>
              <input
                id="pred-title"
                autoComplete="off"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                placeholder={course.trim() ? `Otomatis: Prediksi ${course.trim()}` : "Mis. Soal UAS Kalkulus 2024"}
                className={popupField}
              />
            </div>

            <div>
              <span className={popupLabel}>Jenis ujian</span>
              <div role="radiogroup" aria-label="Jenis ujian" className="grid grid-cols-4 gap-1 rounded-2xl bg-raised p-1">
                {EXAM_TYPES.map((t) => {
                  const on = effectiveType === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setTypeTouched(true);
                        setExamType(t.value);
                      }}
                      className={cn(segment, on ? "bg-primary text-on-primary" : "text-muted hover:text-ink")}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4">
              <ErrorText>{error}</ErrorText>
            </div>
          )}
          {!ready && (
            <p className="mt-4 text-xs text-muted">
              {source === "file" && !hasFiles
                ? "Pilih file soalnya dulu."
                : !course.trim()
                  ? (courses ?? []).length === 0
                    ? "Tinggal tulis nama mata kuliahnya."
                    : "Tinggal pilih mata kuliahnya."
                  : textLength > 0 && textLength < MIN_TEXT
                    ? null
                    : null}
            </p>
          )}
          <ModalActions onCancel={onClose} disabled={loading}>
            <Button type="submit" size="lg" disabled={!ready}>
              Buat Prediksi
            </Button>
          </ModalActions>
        </>
      )}
    </Modal>
  );
}
