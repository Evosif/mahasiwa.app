"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Type, X } from "lucide-react";
import { Button, ErrorText, Input, Label, Textarea } from "@/components/ui";
import { Dropdown } from "@/components/Dropdown";
import { Modal } from "@/components/Modal";
import { CourseSelect } from "@/components/CourseSelect";
import { api } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_MB } from "@/lib/limits";

export type MaterialOption = { id: string; title: string; subject: string };

const ACCEPT = ".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.avif";
const MAX_FILES = 10;

/** Tombol yang membuka popup "Buat Prediksi": unggah soal ujian lama lalu AI memprediksi soal berikutnya. */
export function NewPredictionButton({ materials, className, children }: { materials: MaterialOption[]; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Modal
          className="sm:max-w-[560px]"
          onClose={() => setOpen(false)}
          title="Buat Prediksi Soal"
          description="Unggah soal ujian lama (UTS, UAS, atau kuis). Makin banyak soal, makin akurat prediksinya."
        >
          <PredictionForm materials={materials} />
        </Modal>
      )}
    </>
  );
}

function PredictionForm({ materials }: { materials: MaterialOption[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"file" | "text">("file");
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [count, setCount] = useState(10);
  const [materialId, setMaterialId] = useState("");
  const [course, setCourse] = useState("");
  const [courses, setCourses] = useState<string[]>([]);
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

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    if (tab === "file") {
      if (!files.length) return setError("Pilih minimal satu file soal");
      form.delete("text");
      files.forEach((f) => form.append("files", f));
    } else if (!String(form.get("text") ?? "").trim()) {
      return setError("Tempel teks soal ujian lama terlebih dahulu");
    }
    form.set("count", String(count));
    form.set("materialId", materialId);
    setLoading(true);
    try {
      const { id } = await api<{ id: string }>("/api/exam-predictions", { method: "POST", body: form });
      router.push(`/ujian/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const segment = (on: boolean) =>
    cn("flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold transition-colors", on ? "bg-primary-soft text-primary" : "text-muted hover:text-ink");
  const pill = (on: boolean) =>
    cn("flex-1 rounded-xl border-2 py-2 text-sm font-semibold transition-colors", on ? "border-primary bg-primary-soft text-primary" : "border-line text-muted hover:text-ink");

  return (
    <form onSubmit={onSubmit} className="mt-5 space-y-4">
      <div className="flex gap-1 rounded-2xl border-2 border-line p-1">
        <button type="button" onClick={() => setTab("file")} className={segment(tab === "file")}>
          <FileUp className="size-4" /> Upload file
        </button>
        <button type="button" onClick={() => setTab("text")} className={segment(tab === "text")}>
          <Type className="size-4" /> Tempel teks
        </button>
      </div>

      {tab === "file" ? (
        <div>
          <div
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
              "flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-line p-6 text-center transition-colors",
              drag ? "border-primary bg-primary-soft" : "hover:border-primary/50",
            )}
          >
            <FileUp className="size-7 text-primary" />
            <p className="mt-2 text-sm font-semibold">Klik atau seret file soal ke sini</p>
            <p className="text-xs text-muted">PDF, DOCX, PPTX, TXT, atau foto soal · bisa lebih dari satu · maks. {MAX_UPLOAD_MB} MB/file</p>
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
          {files.length > 0 && (
            <ul className="mt-2.5 space-y-1.5">
              {files.map((f, i) => (
                <li key={f.name + f.size} className="flex items-center gap-2 rounded-xl bg-raised py-1.5 pl-3 pr-1.5 text-sm">
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="shrink-0 text-xs text-muted">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                  <button
                    type="button"
                    onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    aria-label={`Hapus ${f.name}`}
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-card hover:text-danger"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <Textarea name="text" rows={7} placeholder="Tempel soal-soal ujian tahun lalu di sini…" autoFocus />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pred-title">Judul (opsional)</Label>
          <Input id="pred-title" name="title" placeholder="Contoh: UAS Kalkulus 1" />
        </div>
        <div>
          <Label>Mata kuliah</Label>
          <CourseSelect name="subject" courses={courses} value={course} onChange={setCourse} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Jumlah prediksi soal</Label>
          <div className="flex gap-2">
            {[5, 10, 15].map((n) => (
              <button key={n} type="button" onClick={() => setCount(n)} className={pill(count === n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Materi pendukung (opsional)</Label>
          <Dropdown
            aria-label="Materi pendukung"
            value={materialId}
            onChange={setMaterialId}
            options={[{ value: "", label: "Tanpa materi" }, ...materials.map((m) => ({ value: m.id, label: m.subject ? `${m.subject} — ${m.title}` : m.title }))]}
            className="h-[42px] rounded-xl border border-line bg-card px-4 text-sm"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="pred-notes">Kisi-kisi atau pesan dosen (opsional)</Label>
        <Textarea id="pred-notes" name="notes" rows={2} className="min-h-0" placeholder="Contoh: UAS fokus bab 4–6, 5 soal esai" />
      </div>

      <ErrorText>{error}</ErrorText>
      <Button type="submit" loading={loading} className="w-full py-3">
        {loading ? "Membaca soal…" : "Prediksi dengan AI"}
      </Button>
    </form>
  );
}
