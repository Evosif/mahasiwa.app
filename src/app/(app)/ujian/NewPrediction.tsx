"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { Button, ErrorText, popupField, popupLabel } from "@/components/ui";
import { Modal, ModalActions } from "@/components/Modal";
import { CourseChips } from "@/components/CourseChips";
import { FlatIcon } from "@/components/FlatIcon";
import { MahaFlat } from "@/components/MahaFlat";
import { api } from "@/lib/fetcher";
import { cn, formatBytes } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";
import { pickCourse, readLastCourse, rememberCourse } from "@/lib/last-course";
import { detectExamType, type ExamType } from "@/lib/exam-type";

const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif";
const MAX_FILES = 10;
const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: "latihan", label: "Latihan" },
  { value: "kuis", label: "Kuis" },
  { value: "uts", label: "UTS" },
  { value: "uas", label: "UAS" },
];
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);

/** Judul usulan dari nama file: "UAS_Ekonomi_2024.pdf" → "UAS Ekonomi 2024". */
function titleFromFile(name: string) {
  const base = name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return base.slice(0, 150);
}

/** Tombol yang membuka popup "Buat Prediksi": unggah soal ujian lama lalu AI memprediksi soal berikutnya.
 * `subject` = mata kuliah yang langsung terpilih (dari halaman mata kuliah). */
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
 * Popup "Buat Prediksi" ala kartu (sama seperti Materi Baru): Maha bertanya "Punya soal ujian lama?" di banner
 * lembut, lalu satu kartu unggah besar. Detail (judul, jenis ujian) baru muncul setelah file ada dan sudah
 * terisi otomatis dari nama file — pengguna tinggal mengubah kalau perlu. Mata kuliah dipilih lewat chip.
 */
function PredictionForm({ subject = "", onClose }: { subject?: string; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [titleEdited, setTitleEdited] = useState(false);
  const [course, setCourse] = useState(subject);
  const [courses, setCourses] = useState<string[] | null>(null);
  const [examType, setExamType] = useState<ExamType>("latihan");
  const [typePicked, setTypePicked] = useState(false);
  const [showType, setShowType] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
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
    const kept = next.slice(0, MAX_FILES);
    // Judul belum disentuh: pakai nama file pertama supaya pengguna tidak perlu mengetik ulang
    if (!titleEdited && kept[0]) setTitle((cur) => (cur.trim() ? cur : titleFromFile(kept[0].name)));
    setFiles(kept);
  }

  function removeFile(i: number) {
    const next = files.filter((_, j) => j !== i);
    setFiles(next);
    if (!next.length) {
      // Semua file dihapus → kembali ke keadaan awal (judul & jenis ikut direset bila belum diubah manual)
      if (!titleEdited) setTitle("");
      if (!typePicked) {
        setShowType(false);
        setExamType("latihan");
      }
    }
  }

  // Jenis ujian ditebak dari judul & nama file (UTS/UAS/Kuis); pengguna tidak perlu memilih kecuali mau mengubah
  const hinted = detectExamType(title, ...files.map((f) => f.name));
  const effectiveType = typePicked ? examType : hinted;

  function pickType(t: ExamType) {
    setTypePicked(true);
    setExamType(t);
    setShowType(false);
  }
  const typeLabel = EXAM_TYPES.find((t) => t.value === effectiveType)?.label ?? "Latihan";

  const hasFiles = files.length > 0;
  const ready = !!title.trim() && !!course.trim() && hasFiles;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || loading) return;
    setError("");
    const form = new FormData();
    form.set("title", title.trim());
    form.set("subject", course.trim());
    form.set("examType", effectiveType);
    files.forEach((f) => form.append("files", f));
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
          {/* Banner pertanyaan: Maha bertanya, jawabannya kartu unggah di bawah */}
          <div className="fade-up relative mt-5 overflow-hidden rounded-3xl bg-primary-soft px-5 pb-6 pt-6 sm:min-h-[132px] sm:pr-40">
            <div className="relative z-10 max-w-[62%] sm:max-w-none">
              <p className="font-display text-[21px] font-bold leading-[1.15] text-ink sm:text-[24px]">
                Punya soal ujian lama?
              </p>
              <p className="mt-1.5 text-[13px] leading-snug text-muted">
                Unggah fotonya atau filenya — AI tebak soal yang mirip buat latihan.
              </p>
            </div>
            <MahaFlat
              pose="exam"
              className="pointer-events-none absolute -bottom-2 -right-4 w-[118px] sm:-right-2 sm:w-[142px]"
            />
          </div>

          <div className="mt-3.5 space-y-4">
            {/* Kartu unggah: satu-satunya hal yang diminta sebelum file ada */}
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
                          onClick={() => removeFile(i)}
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
                        <Plus className="size-4" strokeWidth={2.2} /> Tambah soal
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
                    "flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors",
                    drag ? "border-primary bg-primary-soft" : "border-transparent bg-sun-soft hover:border-primary/50",
                  )}
                >
                  <FlatIcon name="upload" className="size-12" />
                  {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
                  <span className="mt-3 text-sm font-bold pointer-coarse:hidden">Taruh soal ujianmu di sini</span>
                  <span className="mt-0.5 text-[13px] text-muted pointer-coarse:hidden">atau klik untuk memilih dari perangkat</span>
                  <span className="mt-3 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk memilih file atau foto soal</span>
                  <span className="mt-1 text-xs text-muted">PDF, DOCX, PPTX, TXT, JPG, PNG · maks {MAX_FILES} berkas</span>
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

            {/* Mata kuliah: chip yang bisa diketuk */}
            <div>
              <span className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                Masuk ke mata kuliah
                <span className="text-[11px] font-medium normal-case tracking-normal">bisa diubah nanti</span>
              </span>
              <CourseChips courses={courses} value={course} onChange={setCourse} />
            </div>

            {/* Detail baru muncul setelah file ada — sudah terisi otomatis dari nama file */}
            {hasFiles && (
              <div className="fade-up space-y-4">
                <div>
                  <label htmlFor="pred-title" className={cn(popupLabel, "flex items-baseline justify-between gap-2")}>
                    Judul koleksi
                    {!titleEdited && <span className="text-[11px] font-medium normal-case tracking-normal">dari nama file</span>}
                  </label>
                  <input
                    id="pred-title"
                    autoComplete="off"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setTitleEdited(true);
                    }}
                    maxLength={150}
                    placeholder="Mis. Soal UAS Kalkulus 2024"
                    className={popupField}
                  />
                </div>

                <div>
                  <span className={popupLabel}>Jenis ujian</span>
                  {showType ? (
                    <div role="radiogroup" aria-label="Jenis ujian" className="grid grid-cols-4 gap-1 rounded-2xl bg-raised p-1">
                      {EXAM_TYPES.map((t) => {
                        const on = effectiveType === t.value;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => pickType(t.value)}
                            className={cn(
                              "press h-10 rounded-xl text-[13px] font-bold transition-colors pointer-coarse:h-11 sm:text-sm",
                              on ? "bg-primary text-on-primary" : "text-muted hover:text-ink",
                            )}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex h-12 items-center justify-between gap-3 rounded-2xl border-2 border-line bg-paper px-4">
                      <span className="text-sm font-semibold">
                        {typeLabel}
                        {!typePicked && hinted !== "latihan" && (
                          <span className="ml-2 text-xs font-medium text-muted">ditebak dari nama file</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowType(true)}
                        className="press shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold text-primary transition-colors hover:bg-primary-soft pointer-coarse:py-2"
                      >
                        Ubah
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4">
              <ErrorText>{error}</ErrorText>
            </div>
          )}
          {hasFiles && !ready && (
            <p className="mt-4 text-xs text-muted">
              {!title.trim()
                ? "Tinggal isi judul koleksinya."
                : (courses ?? []).length === 0
                  ? "Tinggal tulis nama mata kuliahnya."
                  : "Tinggal pilih mata kuliahnya."}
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
