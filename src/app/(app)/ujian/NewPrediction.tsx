"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { Button, ErrorText, popupField, popupLabel, popupTextarea } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { CourseChips } from "@/components/CourseChips";
import { FlatIcon, type FlatIconName } from "@/components/FlatIcon";
import { LoadingState } from "@/components/LoadingState";
import { api } from "@/lib/fetcher";
import { cn, formatBytes, formatNumber } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";
import { pickCourse, readLastCourse, rememberCourse } from "@/lib/last-course";
import { detectExamType, type ExamType } from "@/lib/exam-type";

const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif";
const MAX_FILES = 10;
/** Panjang minimal teks soal yang bisa diprediksi (sama dengan batas server). */
const MIN_TEXT = 50;
// Ikon khusus jenis ujian (FlatIcon latihan/kuis/uts/uas) — bukan ikon halaman lain, supaya maknanya tidak kabur.
// Tiap kartu selalu berwarna lembut (tint), terpilih = alas 3D warna tua + centang — tanpa garis tepi solid.
const EXAM_TYPES: { value: ExamType; label: string; desc: string; icon: FlatIconName; tint: string; lip: string }[] = [
  { value: "latihan", label: "Latihan", desc: "Soal bebas", icon: "latihan", tint: "bg-primary-soft", lip: "var(--flat-orange-deep)" },
  { value: "kuis", label: "Kuis", desc: "Cek cepat", icon: "kuis", tint: "bg-sun-soft", lip: "var(--flat-amber-deep)" },
  { value: "uts", label: "UTS", desc: "Tengah semester", icon: "uts", tint: "bg-info-soft", lip: "var(--flat-blue-deep)" },
  { value: "uas", label: "UAS", desc: "Akhir semester", icon: "uas", tint: "bg-success-soft", lip: "var(--flat-green-deep)" },
];
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);

/** Pesan berganti pelan selama AI membaca soal (tanpa angka persen — lamanya tidak bisa dipastikan). */
const LOADING_MSGS = ["Membaca soal-soalnya…", "Mencari pola yang sering keluar…", "Menyusun prediksi & kunci jawaban…"];

type Source = "file" | "text";
type Stage = "source" | "content";
type Dir = "fwd" | "back";

/** Pilihan sumber soal sebagai baris kartu (pola yang sama dengan Materi Baru: ikon berwarna + judul + panah). */
const SOURCE_OPTIONS: { value: Source; label: string; desc: string; icon: FlatIconName; tint: string }[] = [
  { value: "file", label: "Unggah file", desc: "PDF, slide, atau foto soal", icon: "doc", tint: "bg-info-soft" },
  { value: "text", label: "Tempel teks", desc: "Tulis atau salin soal ujiannya", icon: "text", tint: "bg-sun-soft" },
];

/** Textarea tumbuh mengikuti isi, tanpa scrollbar sampai benar-benar melebihi batas. */
function fitTextarea(el: HTMLTextAreaElement, max = 220) {
  el.style.height = "auto";
  const next = Math.min(Math.max(el.scrollHeight, 140), max);
  el.style.height = `${next}px`;
  el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
}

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
 * Popup "Buat Prediksi" bertahap secara alami tanpa stepper bernomor:
 * 1) pilih sumber soal lewat kartu → 2) isi soal; begitu isinya cukup, pilihan koleksi (mata kuliah, judul,
 *    jenis ujian) membuka sendiri dengan animasi. Tombol utama "Buat Prediksi" selalu ada di bawah; mundur
 *    lewat "Ganti sumber" (bukan tombol "Kembali"). Tiap perpindahan tahap meluncur masuk/keluar.
 */
function PredictionForm({ subject = "", onClose }: { subject?: string; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [stage, setStage] = useState<Stage>("source");
  const [dir, setDir] = useState<Dir | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [source, setSource] = useState<Source | null>(null);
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
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [subject]);

  /** Pindah tahap dengan animasi keluar dulu (150 ms), lalu tahap baru masuk dari arah geraknya. */
  function go(next: Stage, d: Dir) {
    if (leaving || next === stage) return;
    setError("");
    setDir(d);
    setLeaving(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setStage(next);
      setLeaving(false);
    }, 150);
  }

  function pickSource(s: Source) {
    setSource(s);
    go("content", "fwd");
  }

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
  const onContent = stage === "content" && !leaving;
  const contentReady = source === "file" ? hasFiles : source === "text" ? textLength >= MIN_TEXT : false;
  const ready = !!course.trim() && contentReady;

  // Jenis ujian: pilihan pengguna diutamakan; kalau belum disentuh, ikuti petunjuk dari judul/file/teks (terlihat
  // di kartu pilihan, jadi tetap jujur — pengguna bisa langsung mengubahnya).
  const hinted = detectExamType(title, ...files.map((f) => f.name), source === "text" ? trimmedText.slice(0, 300) : "");
  const effectiveType = typeTouched ? examType : hinted;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || loading || !source) return;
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

  const chosen = SOURCE_OPTIONS.find((s) => s.value === source);
  const animCls = leaving
    ? dir === "fwd"
      ? "step-out-left"
      : "step-out-right"
    : dir
      ? dir === "fwd"
        ? "step-in-right"
        : "step-in-left"
      : undefined;

  const hint =
    onContent && source === "file" && !hasFiles
      ? "Pilih file soalnya dulu."
      : onContent && contentReady && !course.trim()
        ? (courses ?? []).length === 0
          ? "Tinggal tulis nama mata kuliahnya."
          : "Tinggal pilih mata kuliahnya."
        : null;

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
        <LoadingState
          className="mt-2"
          icon="exam"
          messages={LOADING_MSGS}
          sub="Halaman prediksi terbuka otomatis setelah selesai. Biasanya 30 detik – 2 menit."
        />
      ) : (
        <>
          <div key={stage} className={cn("overflow-x-clip", animCls, leaving && "pointer-events-none")}>
            {stage === "source" ? (
              /* Tahap 1 — pilih sumber soal lewat kartu */
              <div className="fade-up mt-5 space-y-2.5">
                {SOURCE_OPTIONS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => pickSource(s.value)}
                    className="press group flex w-full items-center gap-3.5 rounded-2xl border-2 border-line bg-paper px-3.5 py-3 text-left transition-colors hover:border-primary/60 hover:bg-card sm:px-4 sm:py-3.5"
                  >
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", s.tint)}>
                      <FlatIcon name={s.icon} className="icon-hop size-7" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold leading-snug text-ink">{s.label}</span>
                      <span className="mt-0.5 block truncate text-[13px] leading-snug text-muted">{s.desc}</span>
                    </span>
                    <ChevronRight className="size-[18px] shrink-0 text-muted transition-colors group-hover:text-primary" strokeWidth={2} aria-hidden />
                  </button>
                ))}
              </div>
            ) : (
              /* Tahap 2 — isi soal; koleksi membuka sendiri begitu isinya cukup */
              <div className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", chosen?.tint)}>
                      <FlatIcon name={chosen?.icon ?? "doc"} className="size-6" />
                    </span>
                    <span className="truncate text-sm font-bold">{chosen?.label}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => go("source", "back")}
                    className="press inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full pl-1.5 pr-3 text-[13px] font-bold text-primary transition-colors hover:bg-primary-soft pointer-coarse:h-11"
                  >
                    <ChevronLeft className="size-4" strokeWidth={2.4} /> Ganti sumber
                  </button>
                </div>

                <div className="mt-3">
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
                          autoFocus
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
                </div>

                {/* Koleksi: membuka sendiri dengan animasi begitu isi soal sudah cukup */}
                <div
                  aria-hidden={!contentReady}
                  {...(!contentReady ? { inert: true } : {})}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                    contentReady ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={cn(
                        "space-y-4 pt-5 transition-transform duration-300 ease-out",
                        contentReady ? "translate-y-0" : "-translate-y-2",
                      )}
                    >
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
                        {/* Kartu pilihan 2×2: selalu berwarna lembut + ikon khusus jenis ujian; terpilih = alas 3D
                            warna tua (tanpa garis tepi) + lencana centang di pojok */}
                        <div role="radiogroup" aria-label="Jenis ujian" className="grid grid-cols-2 gap-2.5 pb-1">
                          {EXAM_TYPES.map((t) => {
                            const on = effectiveType === t.value;
                            return (
                              <button
                                key={t.value}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                data-on={on || undefined}
                                style={{ "--tile-lip": t.lip } as React.CSSProperties}
                                onClick={() => {
                                  setTypeTouched(true);
                                  setExamType(t.value);
                                }}
                                className={cn(
                                  "choice-tile relative flex min-w-0 items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left",
                                  t.tint,
                                )}
                              >
                                <FlatIcon name={t.icon} className="size-9 shrink-0" />
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-bold leading-tight text-ink">{t.label}</span>
                                  <span className="mt-0.5 block truncate text-[11.5px] leading-tight text-muted">{t.desc}</span>
                                </span>
                                {on && (
                                  <span className="pop-in absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-card shadow-[0_2px_0_var(--line)]" aria-hidden>
                                    <span className="grid size-4 place-items-center rounded-full text-white" style={{ background: t.lip }}>
                                      <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m2.2 6.3 2.4 2.4 5-5.4" />
                                      </svg>
                                    </span>
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4">
              <ErrorText>{error}</ErrorText>
            </div>
          )}
          {hint && <p className="mt-4 text-xs text-muted">{hint}</p>}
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
