"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpToLine, Image as ImageIcon, Sparkles, X } from "lucide-react";
import { Button, ErrorText, Input } from "@/components/ui";
import { Dropdown } from "@/components/Dropdown";
import { Modal, ModalActions } from "@/components/Modal";
import { CourseSelect } from "@/components/CourseSelect";
import { FileFilledIcon } from "@/components/NoteIcons";
import { api } from "@/lib/fetcher";
import { cn, formatBytes } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";

const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif";
const MAX_FILES = 10;
const EXAM_TYPES = [
  { value: "latihan", label: "Latihan" },
  { value: "kuis", label: "Kuis" },
  { value: "uts", label: "UTS" },
  { value: "uas", label: "UAS" },
];

// Seperti popup Materi Baru (pelajarin.ai): label kecil kapital, kolom bertepi tebal.
const fieldLabel = "mb-2 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted";
const field = "h-12 rounded-2xl border-2 border-line bg-paper/60 px-4 text-sm";
const isImage = (name: string) => /\.(png|jpe?g|webp|avif)$/i.test(name);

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

function PredictionForm({ subject = "", onClose }: { subject?: string; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState(subject);
  const [courses, setCourses] = useState<string[]>([]);
  const [examType, setExamType] = useState("latihan");
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<{ courses: string[] }>("/api/courses")
      .then((r) => setCourses(r.courses))
      .catch(() => {});
  }, []);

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

  const ready = !!title.trim() && !!course.trim() && files.length > 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || loading) return;
    setError("");
    const form = new FormData();
    form.set("title", title.trim());
    form.set("subject", course);
    form.set("examType", examType);
    files.forEach((f) => form.append("files", f));
    setLoading(true);
    try {
      const { id } = await api<{ id: string }>("/api/exam-predictions", { method: "POST", body: form });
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
      title="Buat Prediksi Soal Baru"
      description="Unggah soal ujian lama (PDF, dokumen, atau foto) untuk diprediksi AI."
    >
      <div className="mt-5 space-y-5">
        <div>
          <label htmlFor="pred-title" className={fieldLabel}>
            Judul koleksi <span className="text-danger">*</span>
          </label>
          <Input
            id="pred-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            placeholder="Contoh: Soal UAS Kalkulus 2024"
            className="h-12 rounded-2xl border-2 bg-paper/60"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <div>
            <span className={fieldLabel}>
              Mata kuliah <span className="text-danger">*</span>
            </span>
            <CourseSelect required size="lg" courses={courses} value={course} onChange={setCourse} />
          </div>
          <div>
            <span className={fieldLabel}>Jenis ujian</span>
            <Dropdown aria-label="Jenis ujian" value={examType} onChange={setExamType} options={EXAM_TYPES} className={field} />
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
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
              "flex w-full flex-col items-center rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors",
              drag ? "border-primary bg-primary-soft" : "border-line bg-paper/40 hover:border-primary/50",
            )}
          >
            <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
              <ArrowUpToLine className="size-5" />
            </span>
            {/* Layar sentuh tidak bisa seret-lepas: cukup "ketuk untuk pilih" */}
            <span className="mt-3 text-sm font-bold pointer-coarse:hidden">Tarik & lepas soal di sini</span>
            <span className="mt-0.5 text-sm text-muted pointer-coarse:hidden">atau klik untuk pilih file</span>
            <span className="mt-3 hidden text-sm font-bold pointer-coarse:inline">Ketuk untuk pilih file atau foto soal</span>
            <span className="mt-1 text-xs text-muted">
              PDF, DOCX, PPTX, TXT, JPG, PNG (maks {MAX_UPLOAD_MB}MB, {MAX_FILES} berkas)
            </span>
          </button>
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
          {files.length > 0 && (
            <ul className="mt-3 space-y-2">
              {files.map((f, i) => (
                <li key={`${f.name}-${f.size}`} className="flex items-center gap-3 rounded-2xl border-2 border-line bg-paper/60 px-3 py-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                    {isImage(f.name) ? <ImageIcon className="size-4" /> : <FileFilledIcon className="size-4" />}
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
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorText>{error}</ErrorText>
        </div>
      )}
      <ModalActions onCancel={onClose} disabled={loading}>
        <Button type="submit" size="lg" disabled={!ready} loading={loading}>
          {!loading && <Sparkles className="size-4" />} {loading ? "Membaca soal…" : "Buat Prediksi"}
        </Button>
      </ModalActions>
    </Modal>
  );
}
